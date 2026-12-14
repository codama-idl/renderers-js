# Migration guides

## From 2.x to 3.0

`@codama/renderers-js` 3.0 renders IDLs of the [Codama spec v2](https://github.com/codama-idl/spec/blob/main/MIGRATION.md#from-1x-to-20). Most of the generated code stays the same, so for many projects the upgrade comes down to a few renamed files and stricter instruction builders. If you can't upgrade an IDL to v2 just yet, 2.x keeps working for it.

This guide compares 3.0 with 2.9.1, the latest 2.x release. If you're on an earlier 2.x release, update to 2.9.1 first, as it escapes and validates the IDL values written into generated code. And if you're after the full list of changes, you'll find it in the [changelog](./CHANGELOG.md).

### Quick migration

Most projects get through the upgrade in four steps. The sections after this one go through every change in detail, should you need them.

**1. Install the new versions.** Codama v2 isn't on the `latest` dist-tag yet, so ask for the release candidates explicitly. The renderer now requires Node.js 22.12.0 or later, though this only concerns the environment running it: generated clients still depend on `@solana/kit` `^8.5.0`.

```sh
pnpm add -D @codama/renderers-js@rc codama@rc @codama/upgrade@rc
```

**2. Upgrade your IDL.** The renderer rejects v1 IDLs with a `CODAMA_ERROR__VERSION_MISMATCH` error, so upgrade yours once and commit the result. Anchor IDLs don't need this step, as they are converted to v2 directly.

```sh
pnpm codama upgrade program/idl.json
```

If you'd rather keep your IDL as it is, upgrade it on the fly instead, with a `before` visitor:

```json
{
    "idl": "program/idl.json",
    "before": ["@codama/upgrade"],
    "scripts": { "js": { "from": "@codama/renderers-js", "args": ["clients/js"] } }
}
```

One thing to watch out for: when a v1 default can't be expressed without a resolver, e.g. a conditional value whose condition is a resolver, or a byte delta given by an extra argument, the upgrade replaces it with a resolver for the whole value, named after the instruction and the input, e.g. `resolveCreateByteDelta`. Generated builders call it, so make sure you provide it in your `hooked` folder or through `linkOverrides.resolvers`.

**3. Check your render options.** Most options work as before, but a few things are worth a look:

- If you wrote your own name transformers, they now receive identifiers as written in the IDL, e.g. `transfer_tokens` from an Anchor IDL. That's only a problem for transformers that use the name without a casing helper. The default transformers already handle any casing. See [Name transformers](#name-transformers).
- The object form of `customAccountData` and `customInstructionData` takes an `identifier` instead of a `name`.
- Generated files are now named in kebab-case. If you import generated files directly rather than through their barrels, update those imports, or keep the old names with a `fileName` transformer. See [Generated file names](#generated-file-names).

**4. Regenerate your clients.** Run `pnpm codama run --all`, then fix any type errors in your code. The most common ones come from instruction builders, which now require inputs they can't fill in on their own, such as data fields defaulting to the payer. See [Instruction builders](#instruction-builders).

### Render options

| 2.x                                                        | 3.0                                                            |
| ---------------------------------------------------------- | -------------------------------------------------------------- |
| `customAccountData: [{ name: 'counter' }]`                 | `customAccountData: [{ identifier: 'counter' }]`               |
| `customInstructionData: [{ name: 'transfer' }]`            | `customInstructionData: [{ identifier: 'transfer' }]`          |
| `fileName` defaults to `camelCase(name)`                   | `fileName` defaults to `kebabCase(name)`                       |
| Name transformers receive the camelCase `name` of v1 nodes | Name transformers receive the identifier as written in the IDL |

The string form of the custom data options, e.g. `customAccountData: ['counter']`, is unchanged. Also good to know: options referencing nodes, i.e. `linkOverrides`, `internalNodes`, `nonScalarEnums`, `asyncResolvers` and the custom data options, still compare identifiers by their camelCase form, so `transfer_tokens` and `transferTokens` both match the `transfer_tokens` instruction and existing keys keep working.

### Name transformers

Since v2 identifiers keep their original casing, e.g. `transfer_tokens` from an Anchor IDL, name transformers now receive them as they are. The default transformers already pass every name through a casing helper, e.g. `pascalCase` for type names, so you don't need to do anything unless you've written your own.

If you have, check any transformer that uses the name as it is, as its output now depends on the casing of the IDL. Passing the name through one of the casing helpers your transformer receives fixes it:

```ts
renderVisitor('clients/js', {
    // 2.x: transferTokensData, 3.0: transfer_tokensData
    nameTransformers: { dataType: name => `${name}Data` },
});

renderVisitor('clients/js', {
    // 3.0: transferTokensData
    nameTransformers: { dataType: (name, { camelCase }) => `${camelCase(name)}Data` },
});
```

The `discriminatedUnionDiscriminator` transformer receives the identifier of the node owning the union, e.g. `my_point`, rather than the camelCase name of its data type, e.g. `myPoint`. Unions of events receive the event identifier, e.g. `pinged` rather than `pingedEvent`, and unions nested within another type receive an empty string. The default, `__kind`, is unaffected.

The `encoderFunction` and `decoderFunction` transformers no longer rename the number codecs imported from Kit, e.g. `getU64Encoder`, which only exist under those names.

### Generated file names

Generated files are now named in kebab-case. Imports from the barrels are unaffected, but you'll need to update any deep imports:

```diff
- import { getTransferCheckedInstruction } from './generated/instructions/transferChecked';
+ import { getTransferCheckedInstruction } from './generated/instructions/transfer-checked';
```

If you'd rather keep the previous file names, you can override the `fileName` transformer:

```ts
renderVisitor('clients/js', {
    nameTransformers: { fileName: (name, { camelCase }) => camelCase(name) },
});
```

### Generated names with acronyms

Generated names are now derived from the words of identifiers as the spec splits them, which keeps consecutive capitals together as a single word:

| Identifier  | 2.x                                 | 3.0                                  |
| ----------- | ----------------------------------- | ------------------------------------ |
| `myNFTMint` | `MyNFTMint`, `fetchMyNFTMint`       | `MyNftMint`, `fetchMyNftMint`        |
| `getURL`    | `getGetURLInstruction`, `getURL.ts` | `getGetUrlInstruction`, `get-url.ts` |

Don't worry, identifiers without consecutive capitals, such as `transferChecked` or `initializeAccount2`, render the same names as before.

### Instruction builders

Defaults now only fill in missing inputs, so falsy values such as `0` or `false` are no longer replaced by their default:

```diff
- if (!args.bump) {
+ if (args.bump === undefined) {
```

Inputs that a builder can't fill in on its own are now required by it:

- Data fields defaulting to the payer or the identity are required by every builder, since builders have no payer or identity. The program plugin keeps filling in the payer of its client.
- Data fields filled in by an asynchronous resolver are required by the synchronous builder. The asynchronous builder and the program plugin keep filling them in.

```ts
// 2.x
export type Instruction9Input<TAccountAuthority extends InstructionAccountInput = InstructionAccountInput> = {
    authority: TAccountAuthority;
    authorityArg?: Instruction9InstructionDataArgs['authority'];
};

// 3.0
export type Instruction9Input<TAccountAuthority extends InstructionAccountInput = InstructionAccountInput> = {
    authority: TAccountAuthority;
    authorityArg: Instruction9InstructionDataArgs['authority'];
};
```

A few other changes to the generated builders are worth knowing about:

- Data fields defaulting to a PDA hold its address, e.g. `args.vault = (await findVaultPda(...))[0]`, rather than the `[address, bump]` pair returned by the find function.
- Integer conditions of conditional defaults are compared as `bigint`s, e.g. `BigInt(args.amount) === 5n`, and account conditions by address.
- PDAs pinned to the address of the instruction's own program are derived from the `programAddress` given to the builder, as program plugins already did.
- Account type parameters default to the address the builder fills in, e.g. `TAccountTokenProgram extends string = '...'`, and accounts resolved by a resolver default to `string`.
- Parse functions treat an optional account as omitted when it equals `instruction.programAddress` rather than the address declared in the IDL, so instructions built with a custom `programAddress` parse correctly.

### Values and codecs

Constants, default values, PDA seeds and enum payloads now render each nested value for its type, so 64-bit integers nested within options, arrays, tuples, maps, sets or structs are `bigint` literals and SOL amounts are `Lamports`:

```ts
// 2.x
export const OPTIONAL_AMOUNT: Option<bigint> = some(5);
export const RENT_EXEMPTION: Lamports = 890880;

// 3.0
export const OPTIONAL_AMOUNT: Option<bigint> = some(5n);
export const RENT_EXEMPTION: Lamports = lamports(890880n);
```

- Constants holding a value of a data union, including field discriminator constants, are typed as the loose type of the union, e.g. `CommandArgs`.
- Scalar enums defined inline within a struct, rather than as a defined type, render as data unions, e.g. `{ __kind: 'Fast' }`.
- Zeroable options whose zero value has the size of their item are wrapped in `fixEncoderSize` and `fixDecoderSize`, so types and accounts holding them keep a fixed size.
- Big-endian `u8`, `i8` and `shortU16` integers render the same codecs as little-endian ones.
- Event discriminators that are not raw bytes, e.g. a `u8` or a string, are matched by their encoded bytes through `get…DiscriminatorBytes()`.

### Exports and the program plugin

- Instructions with an `archived` status, and their sub-instructions, are no longer rendered or exported.
- Programs with sub-instructions expose their leaf instructions in the program plugin, along with their parents when `renderParentInstructions` is enabled, instead of their top-level instructions only.
- Accounts, instructions and PDAs listed in `internalNodes` are left out of the program plugin, and internal PDAs are no longer exported from the `pdas` barrel. Generated code using them imports them from their own file, e.g. `../pdas/secret-pda`.

### Errors

When the renderer can't render an IDL, it now throws `CodamaError`s carrying the `path` of the offending node, rather than plain errors or the node itself, which makes the problem much easier to locate. Data fields and extra arguments sharing a name throw `CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE` instead of a plain `Error`, and some IDLs that previously produced incorrect code now throw, e.g. inline PDA defaults missing a seed value (`CODAMA_ERROR__VISITORS__INVALID_PDA_SEED_VALUES`), byte deltas of accounts without a fixed size, or conditions on values that cannot be compared with `===`, such as options or structs (`CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE`).

### Notable additions

Last but not least, here are some of the new things you get in 3.0.

- Instruction builders and program plugin methods carry the `docs` of their instruction, with a `@deprecated` or `@experimental` tag for deprecated or draft instructions.
- Instructions with `returnData` get a type and codecs, e.g. `getTransferInstructionReturnDataDecoder`, named by the new `instructionReturnDataType` transformer.
- Accounts whose data has a fixed size get a size function, e.g. `getCounterSize()`, even without a declared `size`.
- The package exports the `CustomDataOptions`, `LinkOverrides`, `PrettierOptions` and `Fragment` types of its options.
- v2 types render as their closest v1 equivalent: integers and floats as v1 numbers, fixed points as their integer (or `Lamports` for SOL amounts), and date-times and durations as their integer. Enum variants holding any other single type expose it as a one-item `fields` tuple, e.g. `{ __kind: 'Amount'; fields: readonly [bigint] }`.
