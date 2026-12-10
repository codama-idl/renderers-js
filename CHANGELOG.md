# @codama/renderers-js

## 3.0.0-rc.1

### Patch Changes

- [#374](https://github.com/codama-idl/renderers-js/pull/374) [`937249d`](https://github.com/codama-idl/renderers-js/commit/937249d90bd5bf9f92298938d22fcda4683b128f) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Update the Codama dependencies.

## 3.0.0-rc.0

### Major Changes

- [#306](https://github.com/codama-idl/renderers-js/pull/306) [`5438525`](https://github.com/codama-idl/renderers-js/commit/5438525eb6584127fc994e7800450d427c19a1c0) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Require Node.js 22.12.0 or later, as Codama v2 does.
  
  **BREAKING CHANGES**
  
  **Node.js 20 is no longer supported.** The package now declares `"engines": { "node": ">=22.12.0" }`, the first Node.js 22 release that supports `require(esm)` by default. Node.js 20 reached its end of life in April 2026. This only concerns the environment running the renderer: generated clients are unaffected.

- [#343](https://github.com/codama-idl/renderers-js/pull/343) [`7e094e0`](https://github.com/codama-idl/renderers-js/commit/7e094e0554ff6bafbae721b87d2b33c0bc84a227) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Forward the program address of instructions to PDAs pinned to the address of their own program, as program plugins already do, so that they follow a program deployed at another address.

- [#294](https://github.com/codama-idl/renderers-js/pull/294) [`2fad86f`](https://github.com/codama-idl/renderers-js/commit/2fad86f42e46d01227a5379df85fb2ec228659ad) Thanks [@codama-releases](https://github.com/apps/codama-releases)! - Start major 3. Release candidates publish under the `rc` dist-tag while this major is in development.

- [#329](https://github.com/codama-idl/renderers-js/pull/329) [`b9d3506`](https://github.com/codama-idl/renderers-js/commit/b9d35067030276b5fda1b0c0be0cf9f7235a417c) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Report invalid IDLs with `CodamaError`s and document every export of the renderer.
  
  **BREAKING CHANGES**
  
  **The `discriminatedUnionDiscriminator` name transformer receives the identifier of the node owning the union.** It receives the identifier of the defined type, account, event or instruction as written in the IDL, e.g. `my_point`, rather than the camelCase form of its data type, e.g. `myPoint`. Unions of events receive the event identifier, e.g. `pinged` rather than `pingedEvent`, and unions nested within another type receive an empty name instead of their parent's. The default transformer is unaffected.
  
  ```ts
  nameTransformers: { discriminatedUnionDiscriminator: name => `${name}Kind` };
  // type MyPoint = { my_pointKind: 'A' } | ...
  ```
  
  **Invalid references throw `CodamaError`s.** Data fields and extra arguments sharing a name throw `CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE` instead of a plain `Error`, resolver dependencies must be `accounts.<identifier>` or `data.<path>` references, e.g. `data.config.fees[0]`, and field discriminators referring to a missing field or one without a default value throw instead of leaving out their constant.
  
  Dependency ranges that are not semver ranges, such as `workspace:*`, are kept as they are when syncing the `package.json`, without a warning.

- [#347](https://github.com/codama-idl/renderers-js/pull/347) [`5956c19`](https://github.com/codama-idl/renderers-js/commit/5956c191bc5f3b87e57bb2b39762a6504b61bb4c) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix generated code that did not compile or behaved incorrectly in edge cases.
  
  **BREAKING CHANGES**
  
  **Parse functions compare omitted optional accounts with the program address of the instruction.** Instructions built with a custom `programAddress` fill in their omitted optional accounts with that address, so their parse functions now compare against `instruction.programAddress` rather than the address declared in the IDL, which reported those accounts as present.
  
  **Account type parameters default to the address the builder fills in.** An account defaulting to an injected value that resolves to a program or public key now defaults to that address, e.g. `TAccountTokenProgram extends string = '...'`, whilst an account resolved by a resolver defaults to `string` even when it also declares a public key default, since the resolver provides its value.
  
  Recursive defined types listed in `internalNodes` no longer import themselves, constants nesting a data union value within a struct or map are typed as their loose type, negative enum discriminators render as computed keys under `erasableSyntax`, and the `args` of builders no longer redeclare the omitted fields the input already requires.

- [#307](https://github.com/codama-idl/renderers-js/pull/307) [`5acb331`](https://github.com/codama-idl/renderers-js/commit/5acb331bc39d96d17f791bbe44af18f48db98e97) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Render IDLs of the Codama v2 standard. The renderer now depends on the v2 releases of `@codama/nodes`, `@codama/visitors-core` and `@codama/errors`, and on `@codama/fragments` instead of `@codama/renderers-core`.
  
  **BREAKING CHANGES**
  
  **Codama v2 IDLs are required.** The renderer only accepts trees of the v2 standard, and rendering a root node whose `version` is not a 2.x version throws `CODAMA_ERROR__VERSION_MISMATCH`. Upgrade v1 IDLs with the `codama upgrade` command, or with the `upgrade` function or `upgradeToLatestVisitor` of `@codama/upgrade`, e.g. as a `before` visitor of your Codama configuration.
  
  ```json
  {
      "idl": "program/idl.json",
      "before": ["@codama/upgrade"],
      "scripts": { "js": { "from": "@codama/renderers-js", "args": ["clients/js"] } }
  }
  ```
  
  **Names are derived from the spec's word split.** Node identifiers keep their original casing in v2, and every generated name is derived from the words of the identifier as the spec defines them, through the casing helpers of `@codama/fragments/casing`. Identifiers made of consecutive capitals now keep acronyms as single words, e.g. `getURL` becomes `getUrl` rather than `getURL`.
  
  **References within the IDL match identifiers exactly.** Data paths, resolver dependencies, field discriminators, PDA seed values and remaining accounts backed by a data field find their target by its exact identifier, as Codama core does. Option keys referencing nodes, such as `linkOverrides` or `internalNodes`, are compared by their camelCase form.
  
  **Unrenderable nodes report their path.** Errors thrown for nodes that cannot be rendered carry the `path` of the node in their context instead of the node itself, as Codama v2 errors do, and nodes visited outside of a program throw `CODAMA_ERROR__NODE_PATH_PROGRAM_MISSING`.
  
  Data paths entering the data of a linked account, e.g. `mint.data.decimals`, throw `CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE`, since instruction builders only receive account addresses, and data paths that do not exist throw `CODAMA_ERROR__CANNOT_RESOLVE_PATH`.

- [#308](https://github.com/codama-idl/renderers-js/pull/308) [`d93b590`](https://github.com/codama-idl/renderers-js/commit/d93b5903de4c6b9f86309b2fe576a95e495561a9) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Render the type nodes of the Codama v2 standard. Integers and floats render with the same codecs as v1 numbers, and integer values that a JavaScript number cannot represent exactly render as `bigint` literals. Fixed points render as their underlying integer, except SOL amounts (a scale of 9 with a `SOL` unit), which keep rendering as `Lamports`, and date-times and durations render as their underlying integer. The `transforms` of a type node wrap its codecs in order, the first being the innermost, as the v1 wrapper type nodes did, and sentinel counts render as sentinel-sized arrays, sets and maps.
  
  Enum variants render as before when they carry no data, a struct or a tuple, following defined type links to their target. A variant holding a struct through a link spreads its fields, e.g. `{ __kind: 'At' } & Point`, a variant holding a tuple through a link exposes it as its `fields`, and a variant holding any other single type exposes it as a one-item `fields` tuple, e.g. `{ __kind: 'Amount'; fields: readonly [bigint] }`, which encodes to the same bytes. Enum values of such variants pass their value as a one-item tuple, e.g. `command('Amount', [42])`.
  
  Struct field defaults injected from a provider are filled in by instruction builders before encoding. The codec of the struct only fills in their `fallback`, when one is given and no value was, so such fields are optional in the input type of the codec when they have a fallback and required otherwise, as v1 instruction arguments with contextual defaults were.

- [#328](https://github.com/codama-idl/renderers-js/pull/328) [`b12a2b7`](https://github.com/codama-idl/renderers-js/commit/b12a2b71eb2de407459187c2c8be24eb541c0806) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Render instruction builders that previously produced code failing to compile or behaving incorrectly.
  
  **BREAKING CHANGES**
  
  **Default values only fill in missing arguments.** Builders check `args.amount === undefined` instead of `!args.amount`, so given falsy values such as `0` or `false` are no longer replaced by their default.
  
  **Data arguments defaulting to the payer or the identity are required by instruction builders.** Builders have no payer or identity to fill them in with, so their input types require them. The program plugin keeps filling in the payer of its client.
  
  **The program plugin exposes the instructions rendered as pages.** Programs with sub-instructions expose their leaf instructions, along with their parents when `renderParentInstructions` is enabled, instead of their top-level instructions only.
  
  **Inline PDA defaults missing a seed value throw.** They throw `CODAMA_ERROR__VISITORS__INVALID_PDA_SEED_VALUES` instead of deriving another address without that seed.
  
  **Byte deltas of accounts without a fixed size throw.** A byte delta given by an account that has neither a `size` nor a fixed data size throws `CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE`. Accounts whose data has a fixed size now get a size function, e.g. `getCounterSize()`, even without a declared `size`.
  
  Builders also declare the arguments they fill in when every argument is omitted, pass extra arguments to the resolvers of remaining accounts and byte deltas, and fill in the defaults of arguments read by byte deltas. The data of sub-instructions can be extracted with the `customInstructionData` option, and PDA seeds reading an account and a data field of the same name keep both dependencies.

- [#342](https://github.com/codama-idl/renderers-js/pull/342) [`57e088a`](https://github.com/codama-idl/renderers-js/commit/57e088a1d750270076dbd8a5be0c2eec7448248d) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix generated code that did not compile or behaved incorrectly in edge cases.
  
  **BREAKING CHANGES**
  
  **Internal nodes are not exposed by the program plugin.** Accounts, instructions and PDAs listed in `internalNodes` are left out of the program plugin, as they are left out of barrels. Generated code using them, e.g. an instruction defaulting to an internal PDA, imports them from their own file, e.g. `../pdas/secret-pda`.
  
  **Inputs that synchronous builders cannot fill in are required there.** Data fields filled in by an asynchronous resolver, and omitted data fields defaulting to the payer or the identity, are required in the input of synchronous builders. Asynchronous builders and the program plugin keep filling them in.
  
  **Conditional default values compare their condition loosely or throw.** Integer conditions are compared as `bigint`s, e.g. `BigInt(args.amount) === 5n`, account conditions by address, and conditions on values that cannot be compared with `===`, such as options or structs, throw `CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE`.
  
  **Kit number codecs keep their names.** The `encoderFunction` and `decoderFunction` name transformers no longer rename the number codecs imported from Kit, e.g. `getU64Encoder`, which only exist under those names.
  
  Field discriminators of data linked to a defined type are supported.

- [#349](https://github.com/codama-idl/renderers-js/pull/349) [`0244cf4`](https://github.com/codama-idl/renderers-js/commit/0244cf40b3afba42ae2d4be348b4bfc5fe0cc267) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix instruction builders whose data fields are named like an account and filled in by the builder.
  
  **BREAKING CHANGES**
  
  **Data fields defaulting to a PDA hold its address.** Builders filling in a data field from a PDA assign the address of the derived PDA, e.g. `args.vault = (await findVaultPda(...))[0]`, rather than the `[address, bump]` pair returned by the find function, which did not match the type of the field.
  
  Such fields are only renamed in the input of the builder that requires them, e.g. `vaultArg` in the synchronous builder, so asynchronous builders filling them in no longer read an input property that does not exist, and they leave the account of the same name out of the arguments they fill in.

- [#339](https://github.com/codama-idl/renderers-js/pull/339) [`e20f800`](https://github.com/codama-idl/renderers-js/commit/e20f80092cf20a5ff8ca0081f3940f78a7ae1a3f) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Render the docs, lifecycle status and return data of instructions.
  
  **BREAKING CHANGES**
  
  **Archived instructions are left out of the client.** Instructions with an `archived` status, along with their sub-instructions, are no longer rendered, exported, identified or exposed by the program plugin, as the Codama standard specifies. Parents whose sub-instructions are all archived are rendered as leaves.
  
  Instruction builders and program plugin methods are documented with the `docs` of their instruction. Deprecated instructions get a `@deprecated` tag with their status message, so that editors flag their usages, and draft instructions an `@experimental` tag.
  
  ```ts
  /**
   * Transfers tokens.
   *
   * @deprecated Use `newTransfer` instead.
   */
  export function getOldTransferInstruction(...) {}
  ```
  
  Instructions with `returnData` get a type and codecs to decode the data they return, named through the new `instructionReturnDataType` name transformer, e.g. `getTransferInstructionReturnDataDecoder`.

- [#315](https://github.com/codama-idl/renderers-js/pull/315) [`2587c34`](https://github.com/codama-idl/renderers-js/commit/2587c34be6f3119af2e08a51e37c6a4b08eaf9b0) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Name generated files in kebab-case by default, following the identifiers of Codama v2 which keep their original casing.
  
  **BREAKING CHANGES**
  
  **Generated files are named in kebab-case.** Imports from the generated folder barrels are unaffected, but deep imports of individual files must be updated.
  
  ```diff
  - import { getTransferCheckedInstruction } from './generated/instructions/transferChecked';
  + import { getTransferCheckedInstruction } from './generated/instructions/transfer-checked';
  ```
  
  To keep the previous camelCase file names, override the `fileName` name transformer.
  
  ```ts
  renderVisitor(packageFolder, {
      nameTransformers: { fileName: (name, { camelCase }) => camelCase(name) },
  });
  ```

- [#337](https://github.com/codama-idl/renderers-js/pull/337) [`d1bb0f9`](https://github.com/codama-idl/renderers-js/commit/d1bb0f944f0f6e838883e46584af0fe6f1f0bb3c) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Escape and validate IDL values written into generated code.
  
  **BREAKING CHANGES**
  
  **Attributes rendered as they are must hold a value of their type.** Sizes, offsets, counts, error codes, account flags, number formats, bytes encodings, strategies, lifecycles, and integer and float values that do not match their type, e.g. a size given as a string, throw `CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE` instead of being rendered as they are. Error codes must be non-negative integers.
  
  Docs escape comment terminators, e.g. `src/**/*.ts`, and addresses, string values and error messages are rendered as escaped string literals.

- [#330](https://github.com/codama-idl/renderers-js/pull/330) [`4765fec`](https://github.com/codama-idl/renderers-js/commit/4765fec3442c1ab90473f02f04e895b83872b6b0) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Export the types of the renderer options and apply `internalNodes` to PDAs.
  
  **BREAKING CHANGES**
  
  **Custom data options name their node with an `identifier`.** The objects of the `customAccountData` and `customInstructionData` options use `identifier` rather than `name`, as Codama v2 nodes do.
  
  ```diff
  - customAccountData: [{ name: 'counter', importFrom: 'hooked' }],
  + customAccountData: [{ identifier: 'counter', importFrom: 'hooked' }],
  ```
  
  **Internal PDAs are not exported.** PDAs listed in `internalNodes` are rendered but no longer exported from the `pdas` barrel, like other internal nodes. A root barrel exporting nothing but PDAs now exports them too.
  
  The package now exports the `CustomDataOptions`, `LinkOverrides`, `PrettierOptions` and `Fragment` types, along with the `ParsedCustomDataOptions` and `GetImportFromFunction` types of its scope.

- [#322](https://github.com/codama-idl/renderers-js/pull/322) [`41511ba`](https://github.com/codama-idl/renderers-js/commit/41511ba0edd9b114269c3c66967e57df6cf457d3) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Render type nodes and values that previously produced code failing to compile or encoding the wrong bytes.
  
  **BREAKING CHANGES**
  
  **Values are rendered for their type.** Constants, default values, PDA seeds and enum payloads render each nested value for the type it is used as, so 64-bit integers nested within options, arrays, tuples, maps, sets or structs are `bigint` literals and SOL amounts are `Lamports`.
  
  ```ts
  export const OPTIONAL_AMOUNT: Option<bigint> = some(5n); // Was `some(5)`.
  export const RENT: Lamports = lamports(890880n); // Was `890880`.
  ```
  
  Constants holding a value of a data union, including field discriminator constants, e.g. `command('Wait', [30])`, are typed as the loose type of the union, which its helper returns.
  
  **Scalar enums nested within structs render as data unions.** An enum without data defined inline within a struct, rather than as a defined type, has no name to declare a native `enum`, so its values are `{ __kind: 'Fast' }` objects instead of code that did not compile.
  
  **Nested fields named like a field discriminator keep their own default value.** Only the top-level field of the data of an account, event or instruction is filled in with its discriminator constant.
  
  **Event discriminators that are not raw bytes are matched by their encoded bytes.** Event codecs and parse helpers call the `get…DiscriminatorBytes()` function of such discriminators, e.g. a `u8` or a string, instead of comparing their value with the event data.
  
  **The byte order of single-byte and variable-length integers is ignored.** Big-endian `u8`, `i8` and `shortU16` integers render the same codecs as little-endian ones, which accept no byte order.
  
  **Zeroable options with a zero value of their item's size are fixed-size.** Their codecs are wrapped in `fixEncoderSize` and `fixDecoderSize`, so that types and accounts holding them keep a fixed size.

- [#313](https://github.com/codama-idl/renderers-js/pull/313) [`fd1e9b6`](https://github.com/codama-idl/renderers-js/commit/fd1e9b6faf80b7431fef737ceb1aee1b1840ca7f) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Render the instructions of the Codama v2 standard. Instruction arguments are read from the fields of the instruction `data`, extra arguments from `codama.extraArgument` plugins, and resolvers from `codama.resolver` plugins on accounts, data fields, extra arguments, remaining accounts and byte deltas, so that IDLs upgraded from v1 render the same instruction builders as before. Defaults injected from the `provides` of an instruction are resolved like any other default, and references to instruction data may point to nested fields, e.g. `args.config?.fee`.
  
  **BREAKING CHANGES**
  
  **Upgraded defaults that mixed a resolver with other values require a new resolver.** When a v1 default could not be expressed without a resolver, e.g. a conditional value whose condition is a resolver, or a byte delta given by an extra argument, `@codama/upgrade` replaces it with a resolver resolving the whole value, named after the instruction and the input, e.g. `resolveCreateByteDelta`. Generated builders call that resolver, which you must provide alongside your existing ones, e.g. through `linkOverrides.resolvers`.
  
  **Malformed plugins and unsupported injections throw.** A `codama.resolver` or `codama.extraArgument` plugin whose payload does not match the spec, instruction data that is neither a struct nor a defined type link, and a value provided for an injected default nested within instruction data, which builders cannot fill in, throw `CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE` with the path of the offending node.

## 2.9.0

### Minor Changes

- [#292](https://github.com/codama-idl/renderers-js/pull/292) [`27d7495`](https://github.com/codama-idl/renderers-js/commit/27d74959b0947815dd1f4b8a934f30cfa395603b) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Add a `fileName` name transformer controlling the names of generated files and their re-exports from the barrel files. It defaults to the camelCase name used so far, so nothing changes unless it is overridden, e.g. `nameTransformers: { fileName: (name, { kebabCase }) => kebabCase(name) }` writes `my-account.ts` instead of `myAccount.ts`. Documentation blocks also now split their items on line breaks, so multi-line documentation strings render as several lines rather than a single line containing a line break.

- [#244](https://github.com/codama-idl/renderers-js/pull/244) [`9893423`](https://github.com/codama-idl/renderers-js/commit/98934239910b2dd98f6dd3b26b3b6db0ecad52ae) Thanks [@plutohan](https://github.com/plutohan)! - Honor custom variant discriminators when rendering enums. Scalar enums with a custom `discriminator` on any variant are declared with explicit member values and encoded with `useValuesAsDiscriminators`, and discriminated unions map their prefix to the custom values, so the generated codecs match the on-chain layout instead of numbering variants from zero.

### Patch Changes

- [#288](https://github.com/codama-idl/renderers-js/pull/288) [`51d57df`](https://github.com/codama-idl/renderers-js/commit/51d57df699f457e81da9a31ca825ce84c6232511) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Derive every name in generated code from the camelCase form of the node names, so that IDLs whose names are not camelCase — e.g. hand-written JSON IDLs using snake_case — render the same code as their camelCase equivalent. Previously, a few names leaked their raw spelling into generated code (struct value defaults, PDA seed values and the `programName` of identification errors), name conflicts between instruction accounts and arguments were only detected on exact spelling, and errors and constants were sorted by raw name. The keys of the `linkOverrides` option are now matched regardless of their casing too — e.g. `counter_account`, `counterAccount` and `CounterAccount` all refer to the same node — as the `customAccountData`, `customInstructionData`, `internalNodes`, `nonScalarEnums` and `asyncResolvers` options already did.

- [#293](https://github.com/codama-idl/renderers-js/pull/293) [`0092eb9`](https://github.com/codama-idl/renderers-js/commit/0092eb95d3723092c9d3dde383b885500cd1a26e) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Throw `CodamaError`s instead of plain errors when an IDL cannot be rendered, so that callers can identify them by code: `CODAMA_ERROR__DISCRIMINATOR_FIELD_NOT_FOUND` and `CODAMA_ERROR__DISCRIMINATOR_FIELD_HAS_NO_DEFAULT_VALUE` for field discriminators that do not match a field with a default value (previously a single plain error), and `CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE` for instruction input default values the renderer does not support yet, i.e. `accountFieldValueNode` and `injectedValueNode`. The messages of these errors change accordingly.

## 2.8.0

### Minor Changes

- [#272](https://github.com/codama-idl/renderers-js/pull/272) [`d5a4501`](https://github.com/codama-idl/renderers-js/commit/d5a45012e220070f4a0189273af89a6b1aa91355) Thanks [@amilz](https://github.com/amilz)! - Generated account fetchers now accept clients exposing an `rpc` property — such as Kit clients — alongside raw RPCs — i.e. `fetchX`, `fetchMaybeX`, `fetchXFromSeeds` and `fetchMaybeXFromSeeds` accept `ClientWithRpc<GetAccountInfoApi>` whilst `fetchAllX` and `fetchAllMaybeX` accept `ClientWithRpc<GetMultipleAccountsApi>` — so that `fetchMint(client, address)` works without reaching for `client.rpc`. The fetchers unwrap such clients to their RPC before calling `fetchEncodedAccount` and `fetchEncodedAccounts` from `@solana/kit`. Passing an RPC directly behaves exactly as before.

## 2.7.0

### Minor Changes

- [#261](https://github.com/codama-idl/renderers-js/pull/261) [`13a5399`](https://github.com/codama-idl/renderers-js/commit/13a53990f2603abfe6ab7bf0e8ad7a75083cadfa) Thanks [@amilz](https://github.com/amilz)! - Program address overrides now accept address-bearing objects — i.e. the `programAddress` config of instruction builders (sync and async), `find*Pda` functions and `fetch*FromSeeds` / `fetchMaybe*FromSeeds` helpers — so that third-party wrappers such as web3.js's `PublicKey` can be passed directly instead of being converted to an `Address` first. PDA and fetch helpers widen their override to `Address | HasAddress`, whilst instruction builders widen it to `TProgramAddress | { readonly address: TProgramAddress }`. The override is unwrapped to a plain `Address` once at the top of the generated function, so account metas, PDA derivations, resolvers and the returned instruction keep receiving an `Address`. Instruction types still carry the literal program address — the program constant by default, or the overriding address whether it is passed directly or wrapped — so their inferred types are unchanged for existing callers.

- [#258](https://github.com/codama-idl/renderers-js/pull/258) [`c037647`](https://github.com/codama-idl/renderers-js/commit/c037647377122d9ab1ff8e564b7fc8ba290518f3) Thanks [@amilz](https://github.com/amilz)! - Generated account fetchers now accept `Address | HasAddress` — i.e. `fetchX` and `fetchMaybeX` accept `Address<TAddress> | HasAddress<TAddress>` whilst `fetchAllX` and `fetchAllMaybeX` accept `Array<Address | HasAddress>` — so that third-party wrappers such as web3.js's `PublicKey` or a `TransactionSigner` can be passed directly instead of being converted to an `Address` first. The fetchers unwrap such objects to their address before calling `fetchEncodedAccount` and `fetchEncodedAccounts` from `@solana/kit`, and the `TAddress` type parameter is still inferred from the provided object. The returned accounts keep exposing a plain `Address`.

- [#262](https://github.com/codama-idl/renderers-js/pull/262) [`06d1c59`](https://github.com/codama-idl/renderers-js/commit/06d1c593329b10c9675a304a580c822f582cfa21) Thanks [@amilz](https://github.com/amilz)! - Generated program plugins and `is<Program>Error` helpers can now target a custom program address — e.g. a program deployed at a different address on another cluster or in tests. The plugin factory accepts an optional `{ programAddress }` config, which is forwarded to every instruction builder and to the `find*Pda` functions of PDAs derived from the program, whilst each plugin instruction accepts a per-call config that takes precedence over the plugin one. `is<Program>Error` accepts an optional trailing `{ programAddress }` config that defaults to the program address constant. Both accept `Address | HasAddress`. Calling the plugin without a config behaves exactly as before.

## 2.6.0

### Minor Changes

- [#254](https://github.com/codama-idl/renderers-js/pull/254) [`ce4164d`](https://github.com/codama-idl/renderers-js/commit/ce4164dcec65c3cd767e700bfc36de44624dba6b) Thanks [@amilz](https://github.com/amilz)! - Public key types now accept `Address | HasAddress` wherever they are encoded from an input — i.e. instruction data arguments, PDA seeds, account data arguments and defined types — so that third-party wrappers such as web3.js's `PublicKey` can be passed directly instead of being converted to an `Address` first. The loose (`*Args` and `*Seeds`) types are widened to `Address | HasAddress` and are encoded directly by `getAddressEncoder()`, which accepts address-bearing objects since `@solana/kit` 8.5, whilst the strict types and decoders keep yielding an `Address`. Generated clients therefore require `@solana/kit` `^8.5.0`, which is now the default dependency version. Remaining accounts backed by an existing public key array argument likewise unwrap each item to its address via `getAddressFromResolvedInstructionAccount`.
  
  Note that code reading public key values from loose types as plain addresses (e.g. passing `seeds.owner` from an `AssociatedTokenSeeds` or `args.mintAuthority` from a resolver scope to a function expecting an `Address`) needs updating since these values may now be address-bearing objects. Types whose loose and strict variants previously coincided because of public keys (e.g. `export type MyTypeArgs = MyType`) are now declared separately.

## 2.5.0

### Minor Changes

- [#215](https://github.com/codama-idl/renderers-js/pull/215) [`96acbc7`](https://github.com/codama-idl/renderers-js/commit/96acbc7bf0c3ec6d590235452ae6d38db0671cec) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Widen the inputs accepted by generated instruction builders. Non-signer accounts now accept any `InstructionAccountInput` — i.e. an `Address`, a `ProgramDerivedAddress`, any object exposing an `address` property (see `HasAddress`, which lets third-party wrappers such as web3.js's `PublicKey` be passed directly), or an account meta such as `{ address, role: AccountRole.WRITABLE }` to override the role declared by the IDL. Signer accounts accept any `InstructionSignerInput` — i.e. a `TransactionSigner` or an `AccountSignerMeta`. The type parameters of instruction builders and of their input types now capture the input value provided for each account, rather than its address, so that the account metas of the returned instruction reflect the exact values provided (e.g. an inline `role: AccountRole.READONLY` override resolves to a `ReadonlyAccount`). Instruction builders also forward each account's signer flag to `getAccountMetaFactory`. As a result, signers provided for non-signer accounts now merely carry their address instead of being attached as signers, and a value that cannot sign provided for a signer account fails with a dedicated error. Accounts whose bump seed is consumed by an argument no longer require a `ProgramDerivedAddress` at the type level; at runtime, providing a plain address for such an account throws unless the dependent argument is provided explicitly.
  
  Note that call sites providing explicit type arguments to instruction builders or their input types (e.g. `getTransferInstruction<'1111', '2222'>(...)` or `TransferInput<'1111'>`) need updating since these type parameters now expect input types rather than address strings (e.g. `Address<'1111'>`). Generated code now requires `@solana/kit` `^8.3.0`, and the default `@solana/*` dependency versions written to `package.json` have been bumped accordingly.

- [#216](https://github.com/codama-idl/renderers-js/pull/216) [`369f05d`](https://github.com/codama-idl/renderers-js/commit/369f05d4afe23becd637092a897bd970b60133ea) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Remaining accounts provided via the instruction input now accept the same inputs as instruction accounts — i.e. `InstructionAccountInput` for non-signer remaining accounts, `InstructionSignerInput` for signer remaining accounts, and the union of both for remaining accounts that may or may not be signers — and are converted to account metas by the same `getAccountMeta` helper. As a result, addresses are extracted from any address-carrying value (including third-party wrappers such as web3.js's `PublicKey`), explicit account metas override the role derived from the IDL, signers merely carry their address for non-signer remaining accounts, and values that cannot sign are rejected for signer remaining accounts. Remaining accounts backed by an existing instruction argument remain typed by that argument.

### Patch Changes

- [#217](https://github.com/codama-idl/renderers-js/pull/217) [`eab516f`](https://github.com/codama-idl/renderers-js/commit/eab516fa917c78dc6349de05272d762fa6a03f70) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix the `preferRoot` kit import strategy leaking into subsequent renders within the same process. Resolving imports with that strategy used to mutate the shared default module map, so that any later render using the `rootOnly` strategy would import program client helpers from `@solana/program-client-core` instead of `@solana/kit/program-client-core`.

## 2.4.0

### Minor Changes

- [#175](https://github.com/codama-idl/renderers-js/pull/175) [`716f6ef`](https://github.com/codama-idl/renderers-js/commit/716f6ef97e412286b7cb82b0d689a2279222f9c2) Thanks [@ChiefWoods](https://github.com/ChiefWoods)! - Generate typed program constants in program-specific files under a top-level `constants` directory and re-export them from the generated client.

- [#177](https://github.com/codama-idl/renderers-js/pull/177) [`67b330d`](https://github.com/codama-idl/renderers-js/commit/67b330d9f06821bba059b2e289be64e03f4e93d2) Thanks [@macalinao](https://github.com/macalinao)! - Add a new `importExtension` option that appends explicit extensions to relative imports in generated code — `.js`/`.ts` for generated files and `/index.js`/`/index.ts` for generated directories. This enables consumers using Node ESM resolution, Deno, Node type stripping, or TypeScript's `allowImportingTsExtensions`/`rewriteRelativeImportExtensions` options.

- [#178](https://github.com/codama-idl/renderers-js/pull/178) [`68385f9`](https://github.com/codama-idl/renderers-js/commit/68385f9b8b3ad4dd4d153706800d2c231b09cd38) Thanks [@macalinao](https://github.com/macalinao)! - Add a new `erasableSyntax` option that replaces generated `enum` declarations with `const` objects and union types, making generated clients compatible with TypeScript's `erasableSyntaxOnly` option and Node.js type stripping.

- [#174](https://github.com/codama-idl/renderers-js/pull/174) [`a6221c9`](https://github.com/codama-idl/renderers-js/commit/a6221c99f79eb08023e7e4ed4b0427714782bf75) Thanks [@ChiefWoods](https://github.com/ChiefWoods)! - Add event generation from `EventNode`s. Each program event is rendered into a dedicated `events/` page containing its discriminator constants, a typed event payload, encoder/decoder/codec functions and a `parseXxxEvent` helper validating the event discriminators before decoding. Program pages additionally expose an event enum and an `identifyMyProgramEvent` helper mirroring the existing account and instruction identification helpers. Event codecs reference their discriminator constants instead of inlining the bytes, and all generated names are configurable through the new `eventDataType`, `eventParseFunction`, `programEventsEnum`, `programEventsEnumVariant` and `programEventsIdentifierFunction` name transformers.

- [#188](https://github.com/codama-idl/renderers-js/pull/188) [`114b8ca`](https://github.com/codama-idl/renderers-js/commit/114b8cac6c25fb24ab320b34f67233fdd1a68697) Thanks [@amilz](https://github.com/amilz)! - Forward the program address to linked PDA default values in async instruction builders
  
  Instruction accounts defaulting to a linked PDA were derived by calling the generated `find*Pda()` function with no config, so the derivation always used the address baked into that function and silently ignored the `programAddress` passed to the instruction builder. Programs deployed at different addresses per cluster produced instructions aimed at the overridden program with PDAs derived from the original one.
  
  Async builders now pass `{ programAddress }` through to the find function when the PDA is derived from the instruction's own program, matching what the generated `fetch*FromSeeds` account helpers already did. PDAs owned by another program, or pinned to an explicit program ID, keep their own address.
  
  This changes generated output for any client with a same-program linked PDA default, so regenerate after upgrading. PDA finders supplied through `linkOverrides.pdas` are called with the same signature as generated ones, so they must accept a trailing `config: { programAddress?: Address }` argument.

### Patch Changes

- [#176](https://github.com/codama-idl/renderers-js/pull/176) [`3764a46`](https://github.com/codama-idl/renderers-js/commit/3764a46f3eef4abfa6f0641a1923239403b68728) Thanks [@macalinao](https://github.com/macalinao)! - Group type-only imports as `import type { ... }` statements so that generated code no longer leaves empty side-effect imports in JavaScript emitted under `verbatimModuleSyntax`, and fix a missing `type` keyword on PDA seeds type imports in account PDA helpers. Consumers regenerating clients will see cosmetic `import { type A }` → `import type { A }` diffs.

## 2.3.1

### Patch Changes

- [#166](https://github.com/codama-idl/renderers-js/pull/166) [`28793b5`](https://github.com/codama-idl/renderers-js/commit/28793b59497b5f386721961d69eb75c3c351e700) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Support `@codama/nodes@1.10`, whose node array attributes are now optional (`Array<T> | undefined`). Array reads are guarded with `?? []` throughout the renderer, and the new `injectedValueNode` and `accountFieldValueNode` instruction-input default kinds now throw an explicit unsupported-node error rather than being silently mishandled.

## 2.3.0

### Minor Changes

- [#146](https://github.com/codama-idl/renderers-js/pull/146) [`b75dce1`](https://github.com/codama-idl/renderers-js/commit/b75dce1c5bd801e2369eadad935a70c63a333752) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Support `@solana/kit` 6.10.0 in generated program plugins. The generated `xxxProgram()` factory previously annotated its return type as `Omit<T, 'xxx'> & { xxx: XxxPlugin }`, which is no longer assignable to the value returned by `extendClient` now that the latter returns the homomorphic `ExtendedClient<T, TAdditions>` type. The factory now annotates its return type with `ExtendedClient` directly, and the default `@solana/*` dependency versions written into a generated client's `package.json` (via `syncPackageJson`) are bumped to `^6.10.0` so that `ExtendedClient` is available.

- [#143](https://github.com/codama-idl/renderers-js/pull/143) [`f513041`](https://github.com/codama-idl/renderers-js/commit/f5130415cefc29786ef7bddec7439279ef743cf4) Thanks [@amilz](https://github.com/amilz)! - Expose `identifyAccount`, `identifyInstruction`, and `parseInstruction` on generated program plugins. When a program has accounts or instructions with discriminators, the plugin object now surfaces the corresponding identifier and parser helpers as `client.myProgram.identifyAccount(...)`, `client.myProgram.identifyInstruction(...)`, and `client.myProgram.parseInstruction(...)`, making it easier to build indexers without re-importing the per-function helpers.

## 2.2.0

### Minor Changes

- [#140](https://github.com/codama-idl/renderers-js/pull/140) [`467e6cf`](https://github.com/codama-idl/renderers-js/commit/467e6cfecdf9529681efafb0209cd03962e2a106) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Use `extendClient` from `@solana/plugin-core` in generated program plugins instead of manually spreading the client object. This improves type narrowing when composing plugins with overlapping keys. Bump minimum `@solana/kit` dependency to `^6.4.0`.

### Patch Changes

- [#136](https://github.com/codama-idl/renderers-js/pull/136) [`85962b6`](https://github.com/codama-idl/renderers-js/commit/85962b65beac8963da0ad08e7cce4247121c1d77) Thanks [@ioxde](https://github.com/ioxde)! - Use bracket notation for index signature property access

- [#133](https://github.com/codama-idl/renderers-js/pull/133) [`f043320`](https://github.com/codama-idl/renderers-js/commit/f04332075150f867e31668fbc93a7e55d21b76fd) Thanks [@ioxde](https://github.com/ioxde)! - Enable `isolatedDeclarations` support in renderer and generated output

- [#131](https://github.com/codama-idl/renderers-js/pull/131) [`48903ed`](https://github.com/codama-idl/renderers-js/commit/48903ed9033bff647cd2fbd695874e8fbba9fca7) Thanks [@amilz](https://github.com/amilz)! - Include source and dist files in generated package.json for IDE navigation

## 2.1.0

### Minor Changes

- [#129](https://github.com/codama-idl/renderers-js/pull/129) [`ce46ed2`](https://github.com/codama-idl/renderers-js/commit/ce46ed2e7a59e2747ed80c2282ef081a48e0d4ba) Thanks [@amilz](https://github.com/amilz)! - Add PDA derivation to generated program plugin

## 2.0.3

### Patch Changes

- [#126](https://github.com/codama-idl/renderers-js/pull/126) [`f139af5`](https://github.com/codama-idl/renderers-js/commit/f139af5aa8c875ac8b22c15c8e7246d6a8da7e29) Thanks [@piliugin-anton](https://github.com/piliugin-anton)! - Add options export

## 2.0.2

### Patch Changes

- [#124](https://github.com/codama-idl/renderers-js/pull/124) [`d01eb3f`](https://github.com/codama-idl/renderers-js/commit/d01eb3f7a1fe2018a570c09941e89772ee1b8ef7) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Add missing packages in `DEFAULT_DEPENDENCY_VERSIONS` and bump to 6.1.0

## 2.0.1

### Patch Changes

- [#121](https://github.com/codama-idl/renderers-js/pull/121) [`1944b95`](https://github.com/codama-idl/renderers-js/commit/1944b955ad3117f6a30399c6a3700a8ce70712b8) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix the generated plugin instruction type to use `ReturnType<typeof instructionFunction>` instead of manually constructing the return type, and make payer default values optional in the plugin's instruction input type.

## 2.0.0

### Major Changes

- [#114](https://github.com/codama-idl/renderers-js/pull/114) [`9ac7e22`](https://github.com/codama-idl/renderers-js/commit/9ac7e2286d5e74f86ad862442ace467419db0e0c) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Remove the generated `shared.ts` file from the output. Helper types and functions such as `ResolvedAccount`, `InstructionWithByteDelta`, and `getAccountMetaFactory` are now imported from `@solana/kit/program-client-core`.

    **BREAKING CHANGES**
    - The `shared` folder is no longer generated. Any imports from `generated/shared` should be updated to import from `@solana/kit/program-client-core`.
    - The `getAccountMetaFactory` function now requires the account name as the first argument.
    - The `ResolvedAccount` type has been replaced with `ResolvedInstructionAccount`.
    - The `expectSome` function has been replaced with `getNonNullResolvedInstructionInput`.
    - The `expectAddress` function has been replaced with `getAddressFromResolvedInstructionAccount`.
    - The `expectTransactionSigner` function has been replaced with `getResolvedInstructionAccountAsTransactionSigner`.
    - The `expectProgramDerivedAddress` function has been replaced with `getResolvedInstructionAccountAsProgramDerivedAddress`.

- [#117](https://github.com/codama-idl/renderers-js/pull/117) [`b9d76cd`](https://github.com/codama-idl/renderers-js/commit/b9d76cdf4b118ab0522a454459e3dc74e1cb3ea7) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Replace the `useGranularImports` boolean option with a new `kitImportStrategy` option that accepts `'granular'`, `'preferRoot'` (default), or `'rootOnly'`. This provides finer control over how generated code imports from `@solana/kit` versus granular packages like `@solana/addresses` or `@solana/codecs-strings`. The new `'preferRoot'` default imports from `@solana/kit` when possible but falls back to granular packages for symbols not exported from the root entrypoint. The `'rootOnly'` strategy exclusively uses `@solana/kit` (including subpath exports like `@solana/kit/program-client-core`).

    **BREAKING CHANGES**
    - The `useGranularImports` option has been removed. Use `kitImportStrategy: 'granular'` instead of `useGranularImports: true`, and `kitImportStrategy: 'rootOnly'` instead of `useGranularImports: false`.
    - The default import behavior has changed from resolving everything to `@solana/kit` to `'preferRoot'`, which falls back to granular packages for symbols not available on the root `@solana/kit` entrypoint (e.g. `@solana/program-client-core`).

- [#118](https://github.com/codama-idl/renderers-js/pull/118) [`4902cfe`](https://github.com/codama-idl/renderers-js/commit/4902cfe204f33747947c3732fd10087768fc24ec) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Refactor `renderVisitor` to accept `packageFolder` as its primary argument instead of the generated output path. The generated folder is now derived from the package folder using the new `generatedFolder` option (defaults to `'src/generated'`). The `syncPackageJson` option now defaults to `true` and no longer requires a separate `packageFolder` option.

    **BREAKING CHANGES**

    **`renderVisitor` first argument changed.** The first argument is now the package folder (where `package.json` lives) instead of the direct path to the generated output directory.

    ```diff
    - const visitor = renderVisitor('clients/js/src/generated', { packageFolder: 'clients/js' });
    + const visitor = renderVisitor('clients/js');
    ```

    **`packageFolder` option removed.** It is no longer needed since the package folder is now the primary argument.

    **`syncPackageJson` now defaults to `true`.** Previously it defaulted to `false` and required `packageFolder` to be set.

    ```diff
    - renderVisitor('clients/js/src/generated', { packageFolder: 'clients/js', syncPackageJson: true });
    + renderVisitor('clients/js');
    ```

    **New `generatedFolder` option.** If your generated folder is not at `src/generated` relative to the package folder, use the new `generatedFolder` option.

    ```diff
    - renderVisitor('clients/js/custom/output');
    + renderVisitor('clients/js', { generatedFolder: 'custom/output' });
    ```

### Minor Changes

- [#116](https://github.com/codama-idl/renderers-js/pull/116) [`a25e18c`](https://github.com/codama-idl/renderers-js/commit/a25e18cdbfa08551a0a8d52c98c79ae7c8412735) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Generate Kit plugins for each program. The generated plugin function composes with a client object, adding typed `accounts` and `instructions` namespaces. Account entries include codec and self-fetch functions, while instruction entries include self-plan and self-send functions.

- [#115](https://github.com/codama-idl/renderers-js/pull/115) [`4b8bf27`](https://github.com/codama-idl/renderers-js/commit/4b8bf27871bd67fa670181850fb6f9bd76f3bd51) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Use `SolanaError` for generated errors. Generated program clients now throw `SolanaError` with specific error codes instead of generic `Error` objects. This provides better error handling with structured context including the program name and relevant data.

### Patch Changes

- [#113](https://github.com/codama-idl/renderers-js/pull/113) [`0b83e13`](https://github.com/codama-idl/renderers-js/commit/0b83e1310d4aa2f9cf60d4f9a73dacfe1a0694a6) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Add support for subpath exports in `ImportMap`. The `getExternalDependencies` function now correctly handles subpath exports (e.g. `@solana/kit/program-client-core`) by extracting the root package name when checking dependencies.

## 1.7.0

### Minor Changes

- [#109](https://github.com/codama-idl/renderers-js/pull/109) [`531c05f`](https://github.com/codama-idl/renderers-js/commit/531c05fba2c21ee0030d059be6a7aaa7ab66d20a) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Update the Kit dependency and default Kit version for generated clients to ^6.0.0

## 1.6.2

### Patch Changes

- [#104](https://github.com/codama-idl/renderers-js/pull/104) [`3a15fd7`](https://github.com/codama-idl/renderers-js/commit/3a15fd708971698054fd83288883249b1f04d0e8) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Don't generate .prettierignore

- [#107](https://github.com/codama-idl/renderers-js/pull/107) [`b9186a9`](https://github.com/codama-idl/renderers-js/commit/b9186a9976d3bd809e50994afc1a89a951ab5d20) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Cast in template expression to not break eslint rule

## 1.6.1

### Patch Changes

- [#103](https://github.com/codama-idl/renderers-js/pull/103) [`9b0de78`](https://github.com/codama-idl/renderers-js/commit/9b0de78cb7e321fb496dabf0ee5d9d763b39335d) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Generate a prettierignore file when we format the code

- [#100](https://github.com/codama-idl/renderers-js/pull/100) [`6d08d91`](https://github.com/codama-idl/renderers-js/commit/6d08d919dc5e0108a2fc4ec5b72c9a752d905e8d) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Bump to Pretter 3.8.1

- [#101](https://github.com/codama-idl/renderers-js/pull/101) [`0834fa5`](https://github.com/codama-idl/renderers-js/commit/0834fa510c6f60d9b119b23e0355fe80a9ee6134) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Use string interpolation for the Unrecognised instruction error

## 1.6.0

### Minor Changes

- [#96](https://github.com/codama-idl/renderers-js/pull/96) [`d468259`](https://github.com/codama-idl/renderers-js/commit/d468259b053e9ab435eed6cb0f0f56ebe9d8aee7) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Generate a function to both identify and parse an `Instruction`

## 1.5.5

### Patch Changes

- [#86](https://github.com/codama-idl/renderers-js/pull/86) [`c781ee8`](https://github.com/codama-idl/renderers-js/commit/c781ee823680eb8829c08c68c73c0a351f289e0d) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Use standalone format function from Prettier and remove opinionated defaults

- [#87](https://github.com/codama-idl/renderers-js/pull/87) [`e468f89`](https://github.com/codama-idl/renderers-js/commit/e468f89764427f5be175b88a62bb919c540f7817) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Use file path when formatting and format updated package.json

## 1.5.4

### Patch Changes

- [#82](https://github.com/codama-idl/renderers-js/pull/82) [`2b2aa85`](https://github.com/codama-idl/renderers-js/commit/2b2aa85bf23d0c997c73f867ffa3b57afb073554) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix Prettier config resolution by providing file path instead of directory

## 1.5.3

### Patch Changes

- [#79](https://github.com/codama-idl/renderers-js/pull/79) [`f763016`](https://github.com/codama-idl/renderers-js/commit/f763016f4617ab256ed885e3c29546ed6a867a29) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Enable Rollup treeshaking pass

- [#81](https://github.com/codama-idl/renderers-js/pull/81) [`f666488`](https://github.com/codama-idl/renderers-js/commit/f6664882d2528e576d4d4d892f66db3547778031) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Resolve Prettier options from packageFolder option

## 1.5.2

### Patch Changes

- [#70](https://github.com/codama-idl/renderers-js/pull/70) [`ad5cc9b`](https://github.com/codama-idl/renderers-js/commit/ad5cc9bb866dc8a4e4d406bcadeb1583eb2ae7fc) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Add `syncPackageJson`, `packageFolder` and `dependencyVersions` options in order to create or update the package.json of the JS client when generating its code.

## 1.5.1

### Patch Changes

- [#67](https://github.com/codama-idl/renderers-js/pull/67) [`21326d4`](https://github.com/codama-idl/renderers-js/commit/21326d4dd3aee0079ce49e6eb58658811074b797) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Use latest RenderMap type from renderers-core

## 1.5.0

### Minor Changes

- [#62](https://github.com/codama-idl/renderers-js/pull/62) [`62211b3`](https://github.com/codama-idl/renderers-js/commit/62211b37d12d658cb37714b138f20ed95b843a10) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Use the programId attribute of the PdaValueNode when provided to render default values. This enables PDA derivations to set the program address to another account in the same instruction.

### Patch Changes

- [#17](https://github.com/codama-idl/renderers-js/pull/17) [`0461845`](https://github.com/codama-idl/renderers-js/commit/046184580a8d0cbb96a44e7fc867853e752652f2) Thanks [@macalinao](https://github.com/macalinao)! - Include JSDoc comments for generated accounts

## 1.4.3

### Patch Changes

- [#32](https://github.com/codama-idl/renderers-js/pull/32) [`a6da6dc`](https://github.com/codama-idl/renderers-js/commit/a6da6dcad11341847791eb84ac07fe8327454963) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix bug that did not camelcase exported modules properly

## 1.4.2

### Patch Changes

- [`e0cc155`](https://github.com/codama-idl/renderers-js/commit/e0cc15557bbaa896f9b8ec6a632e6fa4703e9de3) Thanks [@lorisleiva](https://github.com/lorisleiva)! - This patch release will publish the previous patch release because there was a version mismatch.

## 1.4.1

### Patch Changes

- [#14](https://github.com/codama-idl/renderers-js/pull/14) [`96d1155`](https://github.com/codama-idl/renderers-js/commit/96d1155e17b8a0f022cf9fe9790f0a70e565294c) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Bump Codama

## 1.4.0

### Minor Changes

- [#825](https://github.com/codama-idl/codama/pull/825) [`412e143`](https://github.com/codama-idl/codama/commit/412e1439f3043eaa1224fa173519216c05368625) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Remove nunjucks templating library and enable browser support

- [#829](https://github.com/codama-idl/codama/pull/829) [`dcf9dd9`](https://github.com/codama-idl/codama/commit/dcf9dd9bc37ac2922a69ff46f8be09e2275fdcdb) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Reimplement `ImportMap` as a functional immutable type

### Patch Changes

- Updated dependencies [[`e5e9077`](https://github.com/codama-idl/codama/commit/e5e90779ebec786cf35932d06110c75ef71137eb), [`e5e9077`](https://github.com/codama-idl/codama/commit/e5e90779ebec786cf35932d06110c75ef71137eb), [`8638fa7`](https://github.com/codama-idl/codama/commit/8638fa7b9b81ca4fb2ad895ec52221a1804649fe), [`5282efe`](https://github.com/codama-idl/codama/commit/5282efe3ad56083e0210d3e76e5834690335fa42), [`0bb08e6`](https://github.com/codama-idl/codama/commit/0bb08e64855ec4671b263dd6c145bb8567eefb94), [`412e143`](https://github.com/codama-idl/codama/commit/412e1439f3043eaa1224fa173519216c05368625)]:
    - @codama/renderers-core@1.2.0
    - @codama/visitors-core@1.3.5
    - @codama/errors@1.3.5
    - @codama/nodes@1.3.5

## 1.3.5

### Patch Changes

- [#788](https://github.com/codama-idl/codama/pull/788) [`44f725e`](https://github.com/codama-idl/codama/commit/44f725e8243edb19b60a3f046974aaef87563f93) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Refactor fragments and render maps so that they are functional and immutable.

- Updated dependencies [[`d6e2349`](https://github.com/codama-idl/codama/commit/d6e23493ee0228765ec3dbdb5c0ff9e712394b29), [`1f9f614`](https://github.com/codama-idl/codama/commit/1f9f614d3ed02439135a6037343f139e8a127c48), [`44f725e`](https://github.com/codama-idl/codama/commit/44f725e8243edb19b60a3f046974aaef87563f93)]:
    - @codama/renderers-core@1.1.0
    - @codama/visitors-core@1.3.4
    - @codama/errors@1.3.4
    - @codama/nodes@1.3.4

## 1.3.4

### Patch Changes

- [#778](https://github.com/codama-idl/codama/pull/778) [`a32c424`](https://github.com/codama-idl/codama/commit/a32c42450bea12a53ccc120e5bcee1c20868f4e0) Thanks [@macalinao](https://github.com/macalinao)! - Add docs to PDA derivation functions

- Updated dependencies []:
    - @codama/errors@1.3.3
    - @codama/nodes@1.3.3
    - @codama/visitors-core@1.3.3
    - @codama/renderers-core@1.0.19

## 1.3.3

### Patch Changes

- [#739](https://github.com/codama-idl/codama/pull/739) [`992176b`](https://github.com/codama-idl/codama/commit/992176b6ea8086bbdfbfe862192669a96df4838c) Thanks [@macalinao](https://github.com/macalinao)! - Update generated JS code to be more linter/formatter friendly

- Updated dependencies [[`b912ac8`](https://github.com/codama-idl/codama/commit/b912ac89b2d041c1f783da8d6f023fdf77dbd7e7)]:
    - @codama/visitors-core@1.3.2
    - @codama/renderers-core@1.0.18
    - @codama/errors@1.3.2
    - @codama/nodes@1.3.2

## 1.3.2

### Patch Changes

- [#733](https://github.com/codama-idl/codama/pull/733) [`3194644`](https://github.com/codama-idl/codama/commit/3194644cd029a2468afb4b66096f53b69c154508) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Use type cast on generated encoder and decoder functions when dealing with fixed-size data enums. This is because the `getDiscriminatedUnion(Encoder|Decoder)` functions do not propagate the fixed-size information.

- Updated dependencies [[`71caa87`](https://github.com/codama-idl/codama/commit/71caa87d7010ecfeed5fb08e79955e5a7e8c0779)]:
    - @codama/visitors-core@1.3.1
    - @codama/renderers-core@1.0.17
    - @codama/errors@1.3.1
    - @codama/nodes@1.3.1

## 1.3.1

### Patch Changes

- [#718](https://github.com/codama-idl/codama/pull/718) [`6466226`](https://github.com/codama-idl/codama/commit/6466226471340209932a073176090b262aae0b84) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Use fixed size return types — e.g. `FixedSizeCodec` or `FixedSizeEncoder` — whenever possible. This avoid fixed-size codecs to be wrongly interpreted as variable-size codecs when wrapped in other codecs.

- [#715](https://github.com/codama-idl/codama/pull/715) [`9536f33`](https://github.com/codama-idl/codama/commit/9536f337370535a6b747a0128ef0c030ae65d299) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix an issue where `getNextOptionalAccount` would not get generated even if optional accounts exist on the instruction.

## 1.3.0

### Minor Changes

- [#714](https://github.com/codama-idl/codama/pull/714) [`855c094`](https://github.com/codama-idl/codama/commit/855c094e0a47ca0cc179bd2516f6dcfda1e3d552) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Use `ReadonlyUint8Arrays` with `InstructionWithData` types

- [#713](https://github.com/codama-idl/codama/pull/713) [`364578e`](https://github.com/codama-idl/codama/commit/364578e45eca74fa24b452cc9ef22222da03ba39) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Update `@solana/kit` dependencies and remove `I` prefixes in types

## 1.2.14

### Patch Changes

- [#609](https://github.com/codama-idl/codama/pull/609) [`fcd0661`](https://github.com/codama-idl/codama/commit/fcd066153512fdf1cd14984514d8df56170a2e98) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Decouple nodes-from-anchor from the JS renderer

## 1.2.13

### Patch Changes

- Updated dependencies []:
    - @codama/errors@1.3.0
    - @codama/nodes@1.3.0
    - @codama/visitors-core@1.3.0
    - @codama/nodes-from-anchor@1.1.14
    - @codama/renderers-core@1.0.16

## 1.2.12

### Patch Changes

- Updated dependencies [[`b12908d`](https://github.com/codama-idl/codama/commit/b12908d60842773c4311ea1f6fe3ea165169712a)]:
    - @codama/nodes-from-anchor@1.1.13
    - @codama/errors@1.2.13
    - @codama/nodes@1.2.13
    - @codama/visitors-core@1.2.13
    - @codama/renderers-core@1.0.15

## 1.2.11

### Patch Changes

- [#556](https://github.com/codama-idl/codama/pull/556) [`1ee6a9b`](https://github.com/codama-idl/codama/commit/1ee6a9b77f4f4f59fdbd4425b025c4b6f2143dcd) Thanks [@spabot](https://github.com/spabot)! - Escape program error messages (fix #544)

- Updated dependencies []:
    - @codama/errors@1.2.12
    - @codama/nodes@1.2.12
    - @codama/visitors-core@1.2.12
    - @codama/nodes-from-anchor@1.1.12
    - @codama/renderers-core@1.0.14

## 1.2.10

### Patch Changes

- [#512](https://github.com/codama-idl/codama/pull/512) [`5071455`](https://github.com/codama-idl/codama/commit/5071455b05359fc427c1d6295e7abb0e39503a15) Thanks [@stegaBOB](https://github.com/stegaBOB)! - Marked additional node type fields as optional

- Updated dependencies [[`5071455`](https://github.com/codama-idl/codama/commit/5071455b05359fc427c1d6295e7abb0e39503a15)]:
    - @codama/visitors-core@1.2.11
    - @codama/nodes@1.2.11
    - @codama/renderers-core@1.0.13
    - @codama/errors@1.2.11
    - @codama/nodes-from-anchor@1.1.11

## 1.2.9

### Patch Changes

- Updated dependencies []:
    - @codama/errors@1.2.10
    - @codama/nodes@1.2.10
    - @codama/visitors-core@1.2.10
    - @codama/nodes-from-anchor@1.1.10
    - @codama/renderers-core@1.0.12

## 1.2.8

### Patch Changes

- Updated dependencies []:
    - @codama/errors@1.2.9
    - @codama/nodes@1.2.9
    - @codama/visitors-core@1.2.9
    - @codama/nodes-from-anchor@1.1.9
    - @codama/renderers-core@1.0.11

## 1.2.7

### Patch Changes

- Updated dependencies []:
    - @codama/errors@1.2.8
    - @codama/nodes@1.2.8
    - @codama/visitors-core@1.2.8
    - @codama/nodes-from-anchor@1.1.8
    - @codama/renderers-core@1.0.10

## 1.2.6

### Patch Changes

- [#485](https://github.com/codama-idl/codama/pull/485) [`7e275ab`](https://github.com/codama-idl/codama/commit/7e275ab51c6d1b20b54ea9f4976b0692a308b2d2) Thanks [@steveluscher](https://github.com/steveluscher)! - The JS renderer depends on `@solana/web3.js` at version 2. That library has been renamed to `@solana/kit` starting from version 2.1. Codama has been updated to use `@solana/kit@^2.1.0` instead of `@solana/web3.js`

- Updated dependencies [[`7e275ab`](https://github.com/codama-idl/codama/commit/7e275ab51c6d1b20b54ea9f4976b0692a308b2d2)]:
    - @codama/errors@1.2.7
    - @codama/nodes@1.2.7
    - @codama/nodes-from-anchor@1.1.7
    - @codama/renderers-core@1.0.9
    - @codama/visitors-core@1.2.7

## 1.2.5

### Patch Changes

- Updated dependencies [[`59125a8`](https://github.com/codama-idl/codama/commit/59125a8ad2250b6c5acf5e445fd0316d74e46649)]:
    - @codama/nodes-from-anchor@1.1.6
    - @codama/errors@1.2.6
    - @codama/nodes@1.2.6
    - @codama/visitors-core@1.2.6
    - @codama/renderers-core@1.0.8

## 1.2.4

### Patch Changes

- Updated dependencies []:
    - @codama/errors@1.2.5
    - @codama/nodes@1.2.5
    - @codama/visitors-core@1.2.5
    - @codama/nodes-from-anchor@1.1.5
    - @codama/renderers-core@1.0.7

## 1.2.3

### Patch Changes

- Updated dependencies [[`f0c2190`](https://github.com/codama-idl/codama/commit/f0c219076af58c098319f4ca9494a98e198d99a1)]:
    - @codama/errors@1.2.4
    - @codama/nodes@1.2.4
    - @codama/nodes-from-anchor@1.1.4
    - @codama/renderers-core@1.0.6
    - @codama/visitors-core@1.2.4

## 1.2.2

### Patch Changes

- Updated dependencies [[`4ceeb5e`](https://github.com/codama-idl/codama/commit/4ceeb5e6c479690fe878d25af6a5d48953adfa6a)]:
    - @codama/errors@1.2.3
    - @codama/nodes@1.2.3
    - @codama/nodes-from-anchor@1.1.3
    - @codama/renderers-core@1.0.5
    - @codama/visitors-core@1.2.3

## 1.2.1

### Patch Changes

- [#425](https://github.com/codama-idl/codama/pull/425) [`7bb6920`](https://github.com/codama-idl/codama/commit/7bb6920d58d268f604889d5181c2dac0300efe0f) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Export `renderVisitor` function of all renderers packages as `default` export.

- Updated dependencies []:
    - @codama/errors@1.2.2
    - @codama/nodes@1.2.2
    - @codama/visitors-core@1.2.2
    - @codama/nodes-from-anchor@1.1.2
    - @codama/renderers-core@1.0.4

## 1.2.0

### Minor Changes

- [#415](https://github.com/codama-idl/codama/pull/415) [`3b6dd96`](https://github.com/codama-idl/codama/commit/3b6dd96430e5568b33e60eb40ebea71afbaa9677) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Update the `Lamports` type to match its latest definition in version `2.0.0` and onwards.

## 1.1.2

### Patch Changes

- Updated dependencies [[`92efaa9`](https://github.com/codama-idl/codama/commit/92efaa9261f38de10a1b691c5b25ea0ecf95360b)]:
    - @codama/nodes-from-anchor@1.1.1
    - @codama/errors@1.2.1
    - @codama/nodes@1.2.1
    - @codama/renderers-core@1.0.3
    - @codama/visitors-core@1.2.1

## 1.1.1

### Patch Changes

- [#334](https://github.com/codama-idl/codama/pull/334) [`2622727`](https://github.com/codama-idl/codama/commit/2622727abf05788bf9dac51a324cfc0a1e0685a7) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Bump dependencies

- Updated dependencies [[`a3225b0`](https://github.com/codama-idl/codama/commit/a3225b0e68e59746f911865653bb1d05c3aec22b), [`2622727`](https://github.com/codama-idl/codama/commit/2622727abf05788bf9dac51a324cfc0a1e0685a7), [`d956af2`](https://github.com/codama-idl/codama/commit/d956af2db05b9499e6836b765599cacb20e179b9)]:
    - @codama/nodes@1.2.0
    - @codama/nodes-from-anchor@1.1.0
    - @codama/visitors-core@1.2.0
    - @codama/errors@1.2.0
    - @codama/renderers-core@1.0.2

## 1.1.0

### Minor Changes

- [#284](https://github.com/codama-idl/codama/pull/284) [`d1bab68`](https://github.com/codama-idl/codama/commit/d1bab68c1c987df83da9684058e1f4316d557720) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix LinkNode paths for JavaScript `getTypeManifestVisitors`

### Patch Changes

- Updated dependencies [[`c31eea8`](https://github.com/codama-idl/codama/commit/c31eea83c3f8659094324acc2b780054d72b7e90), [`81dedc1`](https://github.com/codama-idl/codama/commit/81dedc195feab40bfc3aa676a633a8340ad56e24), [`4799a7f`](https://github.com/codama-idl/codama/commit/4799a7f291677304823aa206bed64baabc20eb5b), [`1f52f00`](https://github.com/codama-idl/codama/commit/1f52f00ba2a75a783879abfbaf4397c3e04e4db4), [`ce4936c`](https://github.com/codama-idl/codama/commit/ce4936c031a2ba07f1bdb52cab8debcfec810d8c), [`e95783b`](https://github.com/codama-idl/codama/commit/e95783bf02fd12327ca5b6f1c1c4e50e189dd241)]:
    - @codama/visitors-core@1.1.0
    - @codama/nodes-from-anchor@1.0.1
    - @codama/renderers-core@1.0.1
    - @codama/errors@1.1.0
    - @codama/nodes@1.1.0

## 1.0.1

### Patch Changes

- [#245](https://github.com/codama-idl/codama/pull/245) [`e02e2ad`](https://github.com/codama-idl/codama/commit/e02e2ad9c03caacb02c4bf24d6b7d962ba3b80c6) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix JS rendering issues for instruction edge cases

## 1.0.0

### Major Changes

- [#236](https://github.com/codama-idl/codama/pull/236) [`4057b0d`](https://github.com/codama-idl/codama/commit/4057b0d6bb28a207ff6d473aa117d81336a323d8) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Publish codama v1 packages

### Patch Changes

- Updated dependencies [[`4057b0d`](https://github.com/codama-idl/codama/commit/4057b0d6bb28a207ff6d473aa117d81336a323d8)]:
    - @codama/errors@1.0.0
    - @codama/nodes@1.0.0
    - @codama/nodes-from-anchor@1.0.0
    - @codama/renderers-core@1.0.0
    - @codama/visitors-core@1.0.0

## 0.22.0

### Minor Changes

- [#183](https://github.com/codama-idl/codama/pull/183) [`c8c5934`](https://github.com/codama-idl/codama/commit/c8c593466294f3ec7dca1fb828254e10aa312925) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Add `InstructionLinkNode`, `InstructionAccountLinkNode` and `InstructionArgumentLinkNode`

- [#175](https://github.com/codama-idl/codama/pull/175) [`2b1259b`](https://github.com/codama-idl/codama/commit/2b1259b566aa439ca61c28f7ef72ff9c0817e540) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Remove `importFrom` attributes from link nodes and resolvers

    Instead, a new `linkOverrides` attribute is introduced on all renderers to redirect a link node or a resolver to a custom path or module.

### Patch Changes

- [#224](https://github.com/codama-idl/codama/pull/224) [`345a145`](https://github.com/codama-idl/codama/commit/345a145bb9a9b181c8db9435a46d35dacbfced41) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Add an optional programAddress override to instruction builders

- Updated dependencies [[`c8c5934`](https://github.com/codama-idl/codama/commit/c8c593466294f3ec7dca1fb828254e10aa312925), [`2b1259b`](https://github.com/codama-idl/codama/commit/2b1259b566aa439ca61c28f7ef72ff9c0817e540), [`93a318a`](https://github.com/codama-idl/codama/commit/93a318a9b7ee435eb37934b0ab390e160d50968b)]:
    - @codama/visitors-core@0.22.0
    - @codama/errors@0.22.0
    - @codama/nodes@0.22.0
    - @codama/renderers-core@0.22.0
    - @codama/nodes-from-anchor@0.22.0

## 0.21.9

### Patch Changes

- [`4f6c8a9`](https://github.com/codama-idl/codama/commit/4f6c8a971e70010d246b2691ccde847f0162b981) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Add an optional programAddress override to instruction builders

- Updated dependencies [[`a6849d3`](https://github.com/codama-idl/codama/commit/a6849d36a828e2b6b703f2a86d2ea0ae6d2fa0d8)]:
    - @codama/errors@0.21.5
    - @codama/nodes@0.21.5
    - @codama/nodes-from-anchor@0.21.3
    - @codama/renderers-core@0.21.3
    - @codama/visitors-core@0.21.5

## 0.21.8

### Patch Changes

- [#200](https://github.com/codama-idl/codama/pull/200) [`6639091`](https://github.com/codama-idl/codama/commit/6639091714ae3b5c4330f0b1f43816fea373d55f) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix a bug that reuses the same `ImportMap` within different code fragments

## 0.21.7

### Patch Changes

- Updated dependencies []:
    - @codama/errors@0.21.4
    - @codama/nodes@0.21.4
    - @codama/visitors-core@0.21.4
    - @codama/nodes-from-anchor@0.21.2
    - @codama/renderers-core@0.21.2

## 0.21.6

### Patch Changes

- [#123](https://github.com/codama-idl/codama/pull/123) [`59ceb1d`](https://github.com/codama-idl/codama/commit/59ceb1d7803307b3a1a5e23ea3267934ad87bfc6) Thanks [@dependabot](https://github.com/apps/dependabot)! - Update prettier

- Updated dependencies [[`59ceb1d`](https://github.com/codama-idl/codama/commit/59ceb1d7803307b3a1a5e23ea3267934ad87bfc6)]:
    - @codama/nodes-from-anchor@0.21.1
    - @codama/visitors-core@0.21.3
    - @codama/renderers-core@0.21.1
    - @codama/errors@0.21.3
    - @codama/nodes@0.21.3

## 0.21.5

### Patch Changes

- Updated dependencies [[`23e3dc2`](https://github.com/codama-idl/codama/commit/23e3dc2da6072fefc40e8205c19e44b646aa40a0), [`33de843`](https://github.com/codama-idl/codama/commit/33de84386af661dc870b248b5301dafe1df2aba2), [`f13abb0`](https://github.com/codama-idl/codama/commit/f13abb01fc4a6fc76fe4566e3f667aab92b43480)]:
    - @codama/visitors-core@0.21.2
    - @codama/nodes-from-anchor@0.21.0
    - @codama/renderers-core@0.21.0
    - @codama/errors@0.21.2
    - @codama/nodes@0.21.2

## 0.21.4

### Patch Changes

- [#168](https://github.com/codama-idl/codama/pull/168) [`2e8ce36`](https://github.com/codama-idl/codama/commit/2e8ce36af43a853673b0805c86a62672869de487) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Export discriminator constants for instructions and accounts

- Updated dependencies [[`2e8ce36`](https://github.com/codama-idl/codama/commit/2e8ce36af43a853673b0805c86a62672869de487)]:
    - @codama/visitors-core@0.21.1
    - @codama/renderers-core@0.20.8
    - @codama/nodes-from-anchor@0.20.10
    - @codama/errors@0.21.1
    - @codama/nodes@0.21.1

## 0.21.3

### Patch Changes

- [#161](https://github.com/codama-idl/codama/pull/161) [`524687c`](https://github.com/codama-idl/codama/commit/524687cfe4b1a5e7a64cd133191bc1548f580d5b) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Use lamports type/encoder/decoder for SolAmountTypeNode

- [#160](https://github.com/codama-idl/codama/pull/160) [`87bab8a`](https://github.com/codama-idl/codama/commit/87bab8ad6f2e40903064be9258a741e176eeef77) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Bump to web3js rc

## 0.21.2

### Patch Changes

- [#138](https://github.com/codama-idl/codama/pull/138) [`af8ac37`](https://github.com/codama-idl/codama/commit/af8ac374192d1c1b6c834c31fa30bc72d4b7da8e) Thanks [@mcintyre94](https://github.com/mcintyre94)! - Use ReadonlyUint8Array for identifying accounts/instructions by data

## 0.21.1

### Patch Changes

- [#127](https://github.com/codama-idl/codama/pull/127) [`62545be`](https://github.com/codama-idl/codama/commit/62545be66e44747d7fd31f186a7a3c856ea2ad9c) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Add isProgramError helper

## 0.21.0

### Minor Changes

- [#110](https://github.com/codama-idl/codama/pull/110) [`2d45383`](https://github.com/codama-idl/codama/commit/2d453830621047da2a18001ab427db9b603ad025) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Update renderers to tp4 of web3.js

- [#111](https://github.com/codama-idl/codama/pull/111) [`2f26050`](https://github.com/codama-idl/codama/commit/2f26050ddbcbdefcefbd853e1017a30c94442e1f) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Add `RemainderOptionTypeNode`

    A node that represents an optional item using a child `TypeNode` such that the item can either be present — i.e. `Some<T>` — or absent — i.e. `None` — depending on whether or not there are remaining bytes in the buffer.

### Patch Changes

- Updated dependencies [[`2f26050`](https://github.com/codama-idl/codama/commit/2f26050ddbcbdefcefbd853e1017a30c94442e1f)]:
    - @codama/visitors-core@0.21.0
    - @codama/errors@0.21.0
    - @codama/nodes@0.21.0
    - @codama/renderers-core@0.20.7
    - @codama/nodes-from-anchor@0.20.9

## 0.20.11

### Patch Changes

- [#102](https://github.com/codama-idl/codama/pull/102) [`bcf6a23`](https://github.com/codama-idl/codama/commit/bcf6a23fa0e0d1f1a064ea6ddcfc9c092190a51f) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Replace \_\_DEV\_\_ with NODE_ENV is not production in codama

- [#103](https://github.com/codama-idl/codama/pull/103) [`93942cc`](https://github.com/codama-idl/codama/commit/93942ccb8cb87d4f4ede1ef3e2398e10635dbaf2) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Replace \_\_DEV\_\_ with NODE_ENV is not production in generated code

- Updated dependencies [[`bcf6a23`](https://github.com/codama-idl/codama/commit/bcf6a23fa0e0d1f1a064ea6ddcfc9c092190a51f), [`4979b94`](https://github.com/codama-idl/codama/commit/4979b94720465a58538ee61bb1a4a23fd5471511)]:
    - @codama/renderers-core@0.20.6
    - @codama/errors@0.20.6
    - @codama/nodes@0.20.6
    - @codama/nodes-from-anchor@0.20.8
    - @codama/visitors-core@0.20.6

## 0.20.10

### Patch Changes

- Updated dependencies [[`908acba`](https://github.com/codama-idl/codama/commit/908acba99cdb0b761ed79aebf6828e23fde97ef8), [`88572e8`](https://github.com/codama-idl/codama/commit/88572e8eaffe09b5b8c48c4e9aebfdeb8bc149e6)]:
    - @codama/nodes-from-anchor@0.20.7
    - @codama/errors@0.20.5
    - @codama/nodes@0.20.5
    - @codama/visitors-core@0.20.5
    - @codama/renderers-core@0.20.5

## 0.20.9

### Patch Changes

- [#53](https://github.com/codama-idl/codama/pull/53) [`e3e4099`](https://github.com/codama-idl/codama/commit/e3e4099e33b4d1dd9bc63e9c4997dc00426c8010) Thanks [@febo](https://github.com/febo)! - Filter out type variant on imports

## 0.20.8

### Patch Changes

- [#52](https://github.com/codama-idl/codama/pull/52) [`baeaf14`](https://github.com/codama-idl/codama/commit/baeaf1495ca592f6fdad7d10e9f0bed6f81888f1) Thanks [@lithdew](https://github.com/lithdew)! - Fix rendering PDA helper functions with a default programId.

- [#48](https://github.com/codama-idl/codama/pull/48) [`0771b9d`](https://github.com/codama-idl/codama/commit/0771b9d1c6447db85887831f921dbe92a2e0adfc) Thanks [@lithdew](https://github.com/lithdew)! - Have generated TypeScript code for renderers-js support verbatimModuleSyntax

## 0.20.7

### Patch Changes

- [#46](https://github.com/codama-idl/codama/pull/46) [`bcd5eae`](https://github.com/codama-idl/codama/commit/bcd5eaedf673432106e7cc72273e36f729cc8275) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix unused args variable on sync instruction functions on JS renderer again

## 0.20.6

### Patch Changes

- [#43](https://github.com/codama-idl/codama/pull/43) [`668b550`](https://github.com/codama-idl/codama/commit/668b550aa2172c24ddb3b8751d91e67e94a93fa4) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Allow PdaValueNode to inline their own PdaNode definition

- Updated dependencies [[`668b550`](https://github.com/codama-idl/codama/commit/668b550aa2172c24ddb3b8751d91e67e94a93fa4)]:
    - @codama/nodes@0.20.4
    - @codama/errors@0.20.4
    - @codama/renderers-core@0.20.4
    - @codama/visitors-core@0.20.4

## 0.20.5

### Patch Changes

- Updated dependencies [[`d938e04`](https://github.com/codama-idl/codama/commit/d938e04b8cf5765c5bb2b68916b29e892fd5ad70), [`4bc5823`](https://github.com/codama-idl/codama/commit/4bc5823377824198bd5a6432d16333b2cb1d8b8c)]:
    - @codama/visitors-core@0.20.3
    - @codama/errors@0.20.3
    - @codama/renderers-core@0.20.3
    - @codama/nodes@0.20.3

## 0.20.4

### Patch Changes

- [`964776f`](https://github.com/codama-idl/codama/commit/964776fe73402c236d334032821013674c3b1a5e) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix invalid package dependencies

- Updated dependencies [[`964776f`](https://github.com/codama-idl/codama/commit/964776fe73402c236d334032821013674c3b1a5e)]:
    - @codama/errors@0.20.2
    - @codama/nodes@0.20.2
    - @codama/renderers-core@0.20.2
    - @codama/visitors-core@0.20.2

## 0.20.3

### Patch Changes

- [#29](https://github.com/codama-idl/codama/pull/29) [`5794385`](https://github.com/codama-idl/codama/commit/57943852a2cf3ba6552942d9787f82657d38fafb) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix unused args variable on sync instruction functions

## 0.20.2

### Patch Changes

- [`2857238`](https://github.com/codama-idl/codama/commit/28572383c1f6f6968df88be61d49b41059475d94) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Update renderer headers and pnpm

- [#24](https://github.com/codama-idl/codama/pull/24) [`b9cd6b2`](https://github.com/codama-idl/codama/commit/b9cd6b29f4e5229512a7cc3dd28a6f6074dedd98) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix "object is not extensible" in PDA helper function

## 0.20.1

### Patch Changes

- [#21](https://github.com/codama-idl/codama/pull/21) [`0dec0c8`](https://github.com/codama-idl/codama/commit/0dec0c8fff5e80fafc964416058e4ddf1db2bda0) Thanks [@lorisleiva](https://github.com/lorisleiva)! - Fix ESM and CJS exports on renderers

- Updated dependencies [[`0dec0c8`](https://github.com/codama-idl/codama/commit/0dec0c8fff5e80fafc964416058e4ddf1db2bda0)]:
    - @codama/renderers-core@0.20.1
    - @codama/errors@0.20.1
    - @codama/nodes@0.20.1
    - @codama/visitors-core@0.20.1
