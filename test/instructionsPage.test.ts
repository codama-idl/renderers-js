import { CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE, CodamaError } from '@codama/errors';
import {
    accountValueNode,
    argumentValueNode,
    arrayTypeNode,
    booleanTypeNode,
    booleanValueNode,
    conditionalValueNode,
    constantDiscriminatorNode,
    constantPdaSeedNodeFromString,
    constantValueNode,
    constantValueNodeFromBytes,
    definedTypeLinkNode,
    definedTypeNode,
    enumEmptyVariantTypeNode,
    enumTypeNode,
    enumValueNode,
    fieldDiscriminatorNode,
    fixedSizeTypeNode,
    instructionAccountNode,
    instructionArgumentNode,
    injectedValueNode,
    instructionNode,
    instructionRemainingAccountsNode,
    numberTypeNode,
    numberValueNode,
    pdaLinkNode,
    pdaNode,
    pdaSeedValueNode,
    pdaValueNode,
    prefixedCountNode,
    programNode,
    publicKeyTypeNode,
    resolverValueNode,
    rootNode,
    stringTypeNode,
    stringValueNode,
    variablePdaSeedNode,
} from '@codama/nodes';
import { getFromRenderMap } from '@codama/renderers-core';
import { visit } from '@codama/visitors-core';
import { expect, test } from 'vitest';

import { getRenderMapVisitor } from '../src';
import {
    codeContains,
    codeDoesNotContain,
    renderMapContains,
    renderMapContainsImports,
    renderMapDoesNotContain,
} from './_setup';

test('it renders instruction accounts that can either be signer or non-signer', async () => {
    // Given the following instruction with a signer or non-signer account.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isSigner: 'either',
                        isWritable: false,
                        name: 'myAccount',
                    }),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the input to accept either a signer or non-signer input.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        `export type MyInstructionInput<
            TAccountMyAccount extends InstructionAccountInput | InstructionSignerInput =
                InstructionAccountInput | InstructionSignerInput
        > = { myAccount: TAccountMyAccount; };`,
    ]);

    // And we expect the account to be resolved as a signer meta when a signer is provided.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        `ResolvedInstructionAccountMeta<
            TAccountMyAccount,
            InstructionAccountInputAddress<TAccountMyAccount>,
            ReadonlySignerAccount<InstructionAccountInputAddress<TAccountMyAccount>> &
                AccountSignerMeta<InstructionAccountInputAddress<TAccountMyAccount>>
        >`,
    ]);

    // And we expect the runtime signer flag to be forwarded to the account meta factory.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        "myAccount: { value: input.myAccount ?? null, isSigner: 'either', isWritable: false }",
    ]);
});

test('it downgrades the runtime signer flag of signer accounts whose default value may not be a signer', async () => {
    // Given a signer account defaulting to a PDA.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        defaultValue: pdaValueNode(pdaLinkNode('myPda')),
                        isSigner: true,
                        isWritable: false,
                        name: 'myAccount',
                    }),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        pdas: [pdaNode({ name: 'myPda', seeds: [] })],
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the input type to still require a signer.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'TAccountMyAccount extends InstructionSignerInput = InstructionSignerInput',
    ]);

    // But we expect the runtime signer flag to be downgraded to 'either' so that
    // the default value does not fail the signer requirement.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        "myAccount: { value: input.myAccount ?? null, isSigner: 'either', isWritable: false }",
    ]);
});

test('it never upgrades the runtime signer flag of non-signer accounts', async () => {
    // Given a non-signer account defaulting to a signer account.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isSigner: true,
                        isWritable: true,
                        name: 'payer',
                    }),
                    instructionAccountNode({
                        defaultValue: accountValueNode('payer'),
                        isSigner: false,
                        isWritable: false,
                        name: 'owner',
                    }),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the runtime signer flag of the non-signer account to remain false,
    // so that any signer provided for it merely carries its address.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'payer: { value: input.payer ?? null, isSigner: true, isWritable: true }',
        'owner: { value: input.owner ?? null, isSigner: false, isWritable: false }',
    ]);
});

test('it renders extra arguments that default on each other', async () => {
    // Given the following instruction with two extra arguments
    // such that one defaults to the other.
    const node = programNode({
        instructions: [
            instructionNode({
                extraArguments: [
                    instructionArgumentNode({
                        defaultValue: argumentValueNode('bar'),
                        name: 'foo',
                        type: numberTypeNode('u64'),
                    }),
                    instructionArgumentNode({
                        name: 'bar',
                        type: numberTypeNode('u64'),
                    }),
                ],
                name: 'create',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following code to be rendered.
    await renderMapContains(renderMap, 'instructions/create.ts', [
        'const args = { ...input }',
        "if (!args.foo) { args.foo = getNonNullResolvedInstructionInput ( 'bar', args.bar ); }",
    ]);
});

test('it renders the args variable on the async function only if the extra argument has an async default value', async () => {
    // Given the following instruction with an async resolver and an extra argument.
    const node = programNode({
        instructions: [
            instructionNode({
                extraArguments: [
                    instructionArgumentNode({
                        defaultValue: resolverValueNode('myAsyncResolver'),
                        name: 'foo',
                        type: numberTypeNode('u64'),
                    }),
                ],
                name: 'create',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor({ asyncResolvers: ['myAsyncResolver'] }));

    // And split the async and sync functions.
    const [asyncFunction, syncFunction] = getFromRenderMap(renderMap, 'instructions/create.ts').content.split(
        /export\s+function\s+getCreateInstruction/,
    );

    // Then we expect only the async function to contain the args variable.
    await codeContains(asyncFunction, ['// Original args.', 'const args = { ...input }']);
    await codeDoesNotContain(syncFunction, ['// Original args.', 'const args = { ...input }']);
});

test('it only renders the args variable on the async function if the extra argument is used in an async default value', async () => {
    // Given the following instruction with an async resolver depending on
    // an extra argument such that the instruction has no data arguments.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        defaultValue: resolverValueNode('myAsyncResolver', {
                            dependsOn: [argumentValueNode('bar')],
                        }),
                        isSigner: false,
                        isWritable: false,
                        name: 'foo',
                    }),
                ],
                extraArguments: [
                    instructionArgumentNode({
                        name: 'bar',
                        type: numberTypeNode('u64'),
                    }),
                ],
                name: 'create',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor({ asyncResolvers: ['myAsyncResolver'] }));

    // And split the async and sync functions.
    const [asyncFunction, syncFunction] = getFromRenderMap(renderMap, 'instructions/create.ts').content.split(
        /export\s+function\s+getCreateInstruction/,
    );

    // Then we expect only the async function to contain the args variable.
    await codeContains(asyncFunction, ['// Original args.', 'const args = { ...input }']);
    await codeDoesNotContain(syncFunction, ['// Original args.', 'const args = { ...input }']);
});

test('it renders instruction accounts with linked PDAs as default value', async () => {
    // Given the following program with a PDA node and an instruction account using it as default value.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isSigner: true,
                        isWritable: false,
                        name: 'authority',
                    }),
                    instructionAccountNode({
                        defaultValue: pdaValueNode('counter', [
                            pdaSeedValueNode('authority', accountValueNode('authority')),
                        ]),
                        isSigner: false,
                        isWritable: false,
                        name: 'counter',
                    }),
                ],
                name: 'increment',
            }),
        ],
        name: 'counter',
        pdas: [
            pdaNode({
                name: 'counter',
                seeds: [
                    constantPdaSeedNodeFromString('utf8', 'counter'),
                    variablePdaSeedNode('authority', publicKeyTypeNode()),
                ],
            }),
        ],
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following default value to be rendered.
    await renderMapContains(renderMap, 'instructions/increment.ts', [
        'if (!accounts.counter.value) { ' +
            "accounts.counter.value = await findCounterPda( { authority: getAddressFromResolvedInstructionAccount ( 'authority', accounts.authority.value ) }, { programAddress } ); " +
            '}',
    ]);
    await renderMapContainsImports(renderMap, 'instructions/increment.ts', {
        '../pdas': ['findCounterPda'],
    });
});

test('it renders instruction accounts with linked PDA default values that point to another account as the program', async () => {
    // Given the following program with a PDA node and an instruction account using it as default value
    // such that the program used to derive the PDA is another account in the instruction.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isSigner: true,
                        isWritable: false,
                        name: 'authority',
                    }),
                    instructionAccountNode({
                        isSigner: false,
                        isWritable: false,
                        name: 'myProgram',
                    }),
                    instructionAccountNode({
                        defaultValue: pdaValueNode(
                            'counter',
                            [pdaSeedValueNode('authority', accountValueNode('authority'))],
                            accountValueNode('myProgram'),
                        ),
                        isSigner: false,
                        isWritable: false,
                        name: 'counter',
                    }),
                ],
                name: 'increment',
            }),
        ],
        name: 'counter',
        pdas: [
            pdaNode({
                name: 'counter',
                seeds: [
                    constantPdaSeedNodeFromString('utf8', 'counter'),
                    variablePdaSeedNode('authority', publicKeyTypeNode()),
                ],
            }),
        ],
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following default value to be rendered.
    await renderMapContains(renderMap, 'instructions/increment.ts', [
        'if (!accounts.counter.value) { ' +
            "accounts.counter.value = await findCounterPda( { authority: getAddressFromResolvedInstructionAccount ( 'authority', accounts.authority.value ) }, { programAddress: getAddressFromResolvedInstructionAccount ( 'myProgram', accounts.myProgram.value ) } ); " +
            '}',
    ]);
    await renderMapContainsImports(renderMap, 'instructions/increment.ts', {
        '../pdas': ['findCounterPda'],
    });
});

test('it does not render the program address for linked PDA default values that belong to another program', async () => {
    // Given the following program with an instruction account using a PDA from another program as default value.
    const node = rootNode(
        programNode({
            instructions: [
                instructionNode({
                    accounts: [
                        instructionAccountNode({
                            defaultValue: pdaValueNode(pdaLinkNode('counter', 'myOtherProgram')),
                            isSigner: false,
                            isWritable: false,
                            name: 'counter',
                        }),
                    ],
                    name: 'increment',
                }),
            ],
            name: 'myProgram',
            publicKey: '1111',
        }),
        [
            programNode({
                name: 'myOtherProgram',
                pdas: [pdaNode({ name: 'counter', seeds: [] })],
                publicKey: '2222',
            }),
        ],
    );

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the PDA function to keep its own program address.
    await renderMapContains(renderMap, 'instructions/increment.ts', [
        'if (!accounts.counter.value) { accounts.counter.value = await findCounterPda(); }',
    ]);
});

test('it does not render the program address for linked PDA default values with an explicit program ID', async () => {
    // Given the following program with a PDA node pinned to an explicit program ID.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        defaultValue: pdaValueNode('counter'),
                        isSigner: false,
                        isWritable: false,
                        name: 'counter',
                    }),
                ],
                name: 'increment',
            }),
        ],
        name: 'counter',
        pdas: [pdaNode({ name: 'counter', programId: '2222', seeds: [] })],
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the PDA function to keep its own program address.
    await renderMapContains(renderMap, 'instructions/increment.ts', [
        'if (!accounts.counter.value) { accounts.counter.value = await findCounterPda(); }',
    ]);
});

test('it renders instruction arguments with linked PDA default values that forward the program address', async () => {
    // Given the following program with an instruction argument using a PDA as default value.
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        defaultValue: pdaValueNode('counter'),
                        name: 'counterAddress',
                        type: publicKeyTypeNode(),
                    }),
                ],
                name: 'increment',
            }),
        ],
        name: 'counter',
        pdas: [pdaNode({ name: 'counter', seeds: [] })],
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the argument default to use the program address of the instruction.
    await renderMapContains(renderMap, 'instructions/increment.ts', [
        'if (!args.counterAddress) { args.counterAddress = await findCounterPda({ programAddress }); }',
    ]);
});

test('it renders the seeds argument of linked PDA default values that provide no seed values', async () => {
    // Given the following program with a PDA node whose seeds are not filled by the default value.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        defaultValue: pdaValueNode('counter'),
                        isSigner: false,
                        isWritable: false,
                        name: 'counter',
                    }),
                ],
                name: 'increment',
            }),
        ],
        name: 'counter',
        pdas: [
            pdaNode({
                name: 'counter',
                seeds: [variablePdaSeedNode('authority', publicKeyTypeNode())],
            }),
        ],
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the seeds argument to keep its position before the program address.
    await renderMapContains(renderMap, 'instructions/increment.ts', [
        'if (!accounts.counter.value) { accounts.counter.value = await findCounterPda({}, { programAddress }); }',
    ]);
});

test('it renders instruction accounts with inlined PDAs as default value', async () => {
    // Given the following instruction with an inlined PDA default value.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isSigner: true,
                        isWritable: false,
                        name: 'authority',
                    }),
                    instructionAccountNode({
                        defaultValue: pdaValueNode(
                            pdaNode({
                                name: 'counter',
                                seeds: [
                                    constantPdaSeedNodeFromString('utf8', 'counter'),
                                    variablePdaSeedNode('authority', publicKeyTypeNode()),
                                ],
                            }),
                            [pdaSeedValueNode('authority', accountValueNode('authority'))],
                        ),
                        isSigner: false,
                        isWritable: false,
                        name: 'counter',
                    }),
                ],
                name: 'increment',
            }),
        ],
        name: 'counter',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following default value to be rendered.
    await renderMapContains(renderMap, 'instructions/increment.ts', [
        'if (!accounts.counter.value) { ' +
            'accounts.counter.value = await getProgramDerivedAddress( { ' +
            '  programAddress, ' +
            '  seeds: [ ' +
            "    getUtf8Encoder().encode('counter'), " +
            "    getAddressEncoder().encode( getAddressFromResolvedInstructionAccount ( 'authority', accounts.authority.value ) ) " +
            '  ] ' +
            '} ); ' +
            '}',
    ]);
    await renderMapContainsImports(renderMap, 'instructions/increment.ts', {
        '@solana/kit': ['getProgramDerivedAddress'],
    });
});

test('it renders instruction accounts with inlined PDA default values that point to another account as the program', async () => {
    // Given the following instruction with an inlined PDA default value
    // such that the program used to derive the PDA is another account in the instruction.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isSigner: true,
                        isWritable: false,
                        name: 'authority',
                    }),
                    instructionAccountNode({
                        isSigner: false,
                        isWritable: false,
                        name: 'myProgram',
                    }),
                    instructionAccountNode({
                        defaultValue: pdaValueNode(
                            pdaNode({
                                name: 'counter',
                                seeds: [
                                    constantPdaSeedNodeFromString('utf8', 'counter'),
                                    variablePdaSeedNode('authority', publicKeyTypeNode()),
                                ],
                            }),
                            [pdaSeedValueNode('authority', accountValueNode('authority'))],
                            accountValueNode('myProgram'),
                        ),
                        isSigner: false,
                        isWritable: false,
                        name: 'counter',
                    }),
                ],
                name: 'increment',
            }),
        ],
        name: 'counter',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following default value to be rendered.
    await renderMapContains(renderMap, 'instructions/increment.ts', [
        'if (!accounts.counter.value) { ' +
            'accounts.counter.value = await getProgramDerivedAddress( { ' +
            "  programAddress: getAddressFromResolvedInstructionAccount ( 'myProgram', accounts.myProgram.value ), " +
            '  seeds: [ ' +
            "    getUtf8Encoder().encode('counter'), " +
            "    getAddressEncoder().encode( getAddressFromResolvedInstructionAccount ( 'authority', accounts.authority.value ) ) " +
            '  ] ' +
            '} ); ' +
            '}',
    ]);
    await renderMapContainsImports(renderMap, 'instructions/increment.ts', {
        '@solana/kit': ['getProgramDerivedAddress'],
    });
});

test('it renders instruction accounts with inlined PDAs from another program as default value', async () => {
    // Given the following instruction with an inlined PDA default value from another program.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isSigner: true,
                        isWritable: false,
                        name: 'authority',
                    }),
                    instructionAccountNode({
                        defaultValue: pdaValueNode(
                            pdaNode({
                                name: 'counter',
                                programId: '2222',
                                seeds: [
                                    constantPdaSeedNodeFromString('utf8', 'counter'),
                                    variablePdaSeedNode('authority', publicKeyTypeNode()),
                                ],
                            }),
                            [pdaSeedValueNode('authority', accountValueNode('authority'))],
                        ),
                        isSigner: false,
                        isWritable: false,
                        name: 'counter',
                    }),
                ],
                name: 'increment',
            }),
        ],
        name: 'counter',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following default value to be rendered.
    await renderMapContains(renderMap, 'instructions/increment.ts', [
        'if (!accounts.counter.value) { ' +
            'accounts.counter.value = await getProgramDerivedAddress( { ' +
            "  programAddress: '2222' as Address<'2222'>, " +
            '  seeds: [ ' +
            "    getUtf8Encoder().encode('counter'), " +
            "    getAddressEncoder().encode( getAddressFromResolvedInstructionAccount ( 'authority', accounts.authority.value ) ) " +
            '  ] ' +
            '} ); ' +
            '}',
    ]);
    await renderMapContainsImports(renderMap, 'instructions/increment.ts', {
        '@solana/kit': ['type Address', 'getProgramDerivedAddress'],
    });
});

test('it renders constants for instruction field discriminators', async () => {
    // Given the following instruction with a field discriminator.
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        defaultValue: numberValueNode(42),
                        defaultValueStrategy: 'omitted',
                        name: 'myDiscriminator',
                        type: numberTypeNode('u8'),
                    }),
                ],
                discriminators: [fieldDiscriminatorNode('myDiscriminator')],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following constant and function to be rendered
    // And we expect the field default value to use that constant.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'export const MY_INSTRUCTION_MY_DISCRIMINATOR = 42;',
        'export function getMyInstructionMyDiscriminatorBytes(): ReadonlyUint8Array { return getU8Encoder().encode(MY_INSTRUCTION_MY_DISCRIMINATOR); }',
        '(value) => ({ ...value, myDiscriminator: MY_INSTRUCTION_MY_DISCRIMINATOR })',
    ]);
});

test('it renders constants for boolean field discriminators', async () => {
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        defaultValue: booleanValueNode(true),
                        defaultValueStrategy: 'omitted',
                        name: 'myDiscriminator',
                        type: booleanTypeNode(),
                    }),
                ],
                discriminators: [fieldDiscriminatorNode('myDiscriminator')],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor());
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'export const MY_INSTRUCTION_MY_DISCRIMINATOR = true;',
    ]);
});

test('it renders constants for string field discriminators', async () => {
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        defaultValue: stringValueNode('hello'),
                        defaultValueStrategy: 'omitted',
                        name: 'myDiscriminator',
                        type: fixedSizeTypeNode(stringTypeNode('utf8'), 5),
                    }),
                ],
                discriminators: [fieldDiscriminatorNode('myDiscriminator')],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor());
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        "export const MY_INSTRUCTION_MY_DISCRIMINATOR = 'hello';",
    ]);
});

test('it renders constants for enum field discriminators', async () => {
    const node = programNode({
        definedTypes: [
            definedTypeNode({
                name: 'key',
                type: enumTypeNode([enumEmptyVariantTypeNode('Uninitialized'), enumEmptyVariantTypeNode('Asset')]),
            }),
        ],
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        defaultValue: enumValueNode('key', 'Asset'),
                        defaultValueStrategy: 'omitted',
                        name: 'myDiscriminator',
                        type: definedTypeLinkNode('Key'),
                    }),
                ],
                discriminators: [fieldDiscriminatorNode('myDiscriminator')],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor());
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'export const MY_INSTRUCTION_MY_DISCRIMINATOR: Key = Key.Asset;',
    ]);
});

test('it renders constants for bigint field discriminators', async () => {
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        defaultValue: numberValueNode(7),
                        defaultValueStrategy: 'omitted',
                        name: 'myDiscriminator',
                        type: numberTypeNode('u64'),
                    }),
                ],
                discriminators: [fieldDiscriminatorNode('myDiscriminator')],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor());
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'export const MY_INSTRUCTION_MY_DISCRIMINATOR = 7n;',
    ]);
});

test('it renders constants for bigint constant discriminators', async () => {
    const node = programNode({
        instructions: [
            instructionNode({
                discriminators: [
                    constantDiscriminatorNode(constantValueNode(numberTypeNode('u64'), numberValueNode(7))),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor());
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'export const MY_INSTRUCTION_DISCRIMINATOR = 7n;',
    ]);
});

test('it renders large bigint discriminators up to the safe integer range', async () => {
    // Number.MAX_SAFE_INTEGER (2^53 - 1) is the largest integer a numberValueNode can
    // carry exactly, since its value is stored as a 64-bit float. It must render as a
    // BigInt literal for its u64 type.
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        defaultValue: numberValueNode(Number.MAX_SAFE_INTEGER),
                        defaultValueStrategy: 'omitted',
                        name: 'myDiscriminator',
                        type: numberTypeNode('u64'),
                    }),
                ],
                discriminators: [fieldDiscriminatorNode('myDiscriminator')],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor());
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'export const MY_INSTRUCTION_MY_DISCRIMINATOR = 9007199254740991n;',
    ]);
});

test('it renders constants for instruction constant discriminators', async () => {
    // Given the following instruction with two constant discriminators.
    const node = programNode({
        instructions: [
            instructionNode({
                discriminators: [
                    constantDiscriminatorNode(constantValueNodeFromBytes('base16', '1111')),
                    constantDiscriminatorNode(constantValueNodeFromBytes('base16', '2222'), 2),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following constants and functions to be rendered.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'export const MY_INSTRUCTION_DISCRIMINATOR: ReadonlyUint8Array = new Uint8Array([ 17, 17 ]);',
        'export function getMyInstructionDiscriminatorBytes(): ReadonlyUint8Array { return getBytesEncoder().encode(MY_INSTRUCTION_DISCRIMINATOR); }',
        'export const MY_INSTRUCTION_DISCRIMINATOR2: ReadonlyUint8Array = new Uint8Array( [34, 34] );',
        'export function getMyInstructionDiscriminator2Bytes(): ReadonlyUint8Array { return getBytesEncoder().encode(MY_INSTRUCTION_DISCRIMINATOR2); }',
    ]);
});

test('it gives reused resolvers the name and dependencies of the current input', async () => {
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({ isSigner: false, isWritable: false, name: 'owner' }),
                    instructionAccountNode({
                        defaultValue: resolverValueNode('resolve', { dependsOn: [accountValueNode('owner')] }),
                        isSigner: false,
                        isWritable: false,
                        name: 'destination_account',
                    }),
                ],
                arguments: [
                    instructionArgumentNode({ name: 'amount', type: numberTypeNode('u16') }),
                    instructionArgumentNode({
                        defaultValue: resolverValueNode('resolve', { dependsOn: [argumentValueNode('amount')] }),
                        name: 'otherAmount',
                        type: numberTypeNode('u16'),
                    }),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor());
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'const resolverScope = { programAddress, accounts, args };',
        /resolve\(\s*Object\.assign\(\s*\{\},\s*resolverScope,\s*\{\s*dependsOn: \[\{ kind: 'accountValueNode', name: 'owner' \}\],\s*resolvedInputName: 'destinationAccount'/,
        /resolve\(\s*Object\.assign\(\s*\{\},\s*resolverScope,\s*\{\s*dependsOn: \[\{ kind: 'argumentValueNode', name: 'amount' \}\],\s*resolvedInputName: 'otherAmount'/,
    ]);
});

test('it supplies separately declared dependencies to async conditions and nested defaults', async () => {
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({ name: 'flag', type: booleanTypeNode() }),
                    instructionArgumentNode({
                        defaultValue: conditionalValueNode({
                            condition: resolverValueNode('shouldResolve', { dependsOn: [argumentValueNode('flag')] }),
                            ifTrue: resolverValueNode('getValue'),
                        }),
                        name: 'target',
                        type: numberTypeNode('u16'),
                    }),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor({ asyncResolvers: ['shouldResolve'] }));
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        /await shouldResolve\(\s*Object\.assign\(\s*\{\},\s*resolverScope,\s*\{\s*dependsOn: \[\{ kind: 'argumentValueNode', name: 'flag' \}\],\s*resolvedInputName: 'target'/,
        /getValue\(\s*Object\.assign\(\s*\{\},\s*resolverScope,\s*\{\s*dependsOn: \[\],\s*resolvedInputName: 'target'/,
    ]);
});

test('it can override the import of a resolver value node', async () => {
    // Given the following node with a resolver value node.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        defaultValue: resolverValueNode('myResolver'),
                        isSigner: false,
                        isWritable: false,
                        name: 'myAccount',
                    }),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        pdas: [pdaNode({ name: 'counter', seeds: [] })],
        publicKey: '1111',
    });

    // When we render it using a custom import.
    const renderMap = visit(
        node,
        getRenderMapVisitor({
            linkOverrides: {
                resolvers: { myResolver: 'someModule' },
            },
        }),
    );

    // Then we expect the resolver to be exported.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        /myResolver\(\s*Object\.assign\(\s*\{\},\s*resolverScope,\s*\{\s*dependsOn: \[\],\s*resolvedInputName: 'myAccount'/,
    ]);

    // And its import path to be overridden.
    await renderMapContainsImports(renderMap, 'instructions/myInstruction.ts', {
        someModule: ['myResolver'],
    });
});

test('it renders optional config that can override the program address', async () => {
    // Given the following instruction
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect an optional config parameter with an optional programAddress field accepting address-bearing objects
    // And we expect this to be unwrapped and used to override programAddress if it is set
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'config?: { programAddress?: TProgramAddress | { readonly address: TProgramAddress }; }',
        'const programAddressInput = config?.programAddress ?? MY_PROGRAM_PROGRAM_ADDRESS;',
        "const programAddress = typeof programAddressInput === 'string' ? programAddressInput : programAddressInput.address;",
    ]);
});

test('it renders instructions with no accounts and no data', async () => {
    // Given the following instruction with no accounts and no arguments.
    const node = programNode({
        instructions: [instructionNode({ name: 'myInstruction' })],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then the instruction input type is generated as an empty object.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', ['export type MyInstructionInput = {};']);

    // But the instruction function does not use it as an argument.
    await renderMapDoesNotContain(renderMap, 'instructions/myInstruction.ts', ['input: MyInstructionInput']);
});

test('it renders instructions with no accounts but with some omitted data', async () => {
    // Given the following instruction with no accounts but with a discriminator argument.
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        defaultValue: numberValueNode(42),
                        defaultValueStrategy: 'omitted',
                        name: 'myDiscriminator',
                        type: numberTypeNode('u32'),
                    }),
                ],
                discriminators: [fieldDiscriminatorNode('myDiscriminator')],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then the instruction input type is generated as an empty object.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', ['export type MyInstructionInput = {};']);

    // But the instruction function does not use it as an argument.
    await renderMapDoesNotContain(renderMap, 'instructions/myInstruction.ts', ['input: MyInstructionInput']);
});

test('it renders instructions with no accounts but with some arguments', async () => {
    // Given the following instruction with no accounts but with a non-omitted argument.
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        name: 'myArgument',
                        type: numberTypeNode('u32'),
                    }),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following input type to be rendered
    // and used as an argument of the instruction function.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        "export type MyInstructionInput = { myArgument: MyInstructionInstructionDataArgs['myArgument']; };",
        'input: MyInstructionInput',
    ]);
});

test('it renders instructions with no arguments but with some accounts', async () => {
    // Given the following instruction with no arguments but with an account.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isSigner: false,
                        isWritable: false,
                        name: 'myAccount',
                    }),
                ],
                name: 'myInstruction',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following input type to be rendered
    // and used as an argument of the instruction function.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        `export type MyInstructionInput<
            TAccountMyAccount extends InstructionAccountInput = InstructionAccountInput
        > = { myAccount: TAccountMyAccount; };`,
        `export function getMyInstructionInstruction<
            TAccountMyAccount extends InstructionAccountInput,
            TProgramAddress extends Address = typeof MY_PROGRAM_PROGRAM_ADDRESS
        >(
            input: MyInstructionInput<TAccountMyAccount>,
            config?: { programAddress?: TProgramAddress | { readonly address: TProgramAddress }; }
        ): MyInstructionInstruction<
            TProgramAddress,
            ResolvedInstructionAccountMeta<
                TAccountMyAccount,
                InstructionAccountInputAddress<TAccountMyAccount>
            >
        > {`,
    ]);
});

test("it passes the program address for an unset optional account under the default 'programId' strategy", async () => {
    // Given an instruction with an optional account that is not the last account,
    // so account ordering must be preserved when it is unset.
    // See https://github.com/codama-idl/renderers-js/issues/94
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isOptional: true,
                        isSigner: false,
                        isWritable: false,
                        name: 'group',
                    }),
                    instructionAccountNode({
                        isSigner: false,
                        isWritable: true,
                        name: 'permission',
                    }),
                ],
                name: 'myInstruction',
                // optionalAccountStrategy left unset, defaulting to 'programId'.
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor());

    // Then the account meta factory uses the 'programId' strategy and every account keeps
    // its slot in declaration order, so an unset optional account is replaced by the program
    // address rather than dropped.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        "const getAccountMeta = getAccountMetaFactory(programAddress, 'programId');",
        /accounts:\s*\[\s*getAccountMeta\('group', accounts\.group\),\s*getAccountMeta\('permission', accounts\.permission\)\s*\]/,
    ]);
    // And the accounts array is not filtered, so ordering cannot shift.
    await renderMapDoesNotContain(renderMap, 'instructions/myInstruction.ts', [/\.filter\(<T>/]);
});

test("it drops an unset optional account under the legacy 'omitted' strategy", async () => {
    // Given the same instruction but with the legacy 'omitted' strategy, which models
    // Anchor's legacyOptionalAccountsStrategy where unset optional accounts are removed.
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({
                        isOptional: true,
                        isSigner: false,
                        isWritable: false,
                        name: 'group',
                    }),
                    instructionAccountNode({
                        isSigner: false,
                        isWritable: true,
                        name: 'permission',
                    }),
                ],
                name: 'myInstruction',
                optionalAccountStrategy: 'omitted',
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });
    const renderMap = visit(node, getRenderMapVisitor());

    // Then the account meta factory uses the 'omitted' strategy, the optional account's type
    // parameter accepts undefined, and the accounts array is filtered to remove unset accounts.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        "const getAccountMeta = getAccountMetaFactory(programAddress, 'omitted');",
        'TAccountGroup extends string | AccountMeta<string> | undefined = undefined',
        /\.filter\(<T,?>\(x: T \| undefined\): x is T => x !== undefined\)/,
    ]);
});

test('it renders remaining accounts that accept the same inputs as instruction accounts', async () => {
    // Given an instruction with non-signer remaining accounts provided as an input argument.
    const node = programNode({
        instructions: [
            instructionNode({
                name: 'myInstruction',
                remainingAccounts: [
                    instructionRemainingAccountsNode(argumentValueNode('extraAccounts'), { isWritable: true }),
                ],
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the input to accept any instruction account input.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'extraAccounts: Array<InstructionAccountInput>;',
    ]);

    // And we expect the remaining accounts to go through the account meta helper.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        "const getAccountMeta = getAccountMetaFactory(programAddress, 'programId');",
        `const remainingAccounts: AccountMeta[] = args.extraAccounts.map( (value) =>
            getNonNullResolvedInstructionInput(
                'extraAccounts',
                getAccountMeta('extraAccounts', { value, isSigner: false, isWritable: true } )
            )
        );`,
    ]);
});

test('it renders optional remaining accounts that may be signers', async () => {
    // Given an instruction with optional remaining accounts that may or may not be signers.
    const node = programNode({
        instructions: [
            instructionNode({
                name: 'myInstruction',
                remainingAccounts: [
                    instructionRemainingAccountsNode(argumentValueNode('extraAccounts'), {
                        isOptional: true,
                        isSigner: 'either',
                    }),
                ],
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the input to accept both signer and non-signer inputs.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        'extraAccounts?: Array<InstructionAccountInput | InstructionSignerInput>;',
    ]);

    // And we expect the signer flag to be forwarded to the account meta helper.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        `(args.extraAccounts ?? []).map( (value) =>
            getNonNullResolvedInstructionInput(
                'extraAccounts',
                getAccountMeta('extraAccounts', { value, isSigner: 'either', isWritable: false } )
            )
        );`,
    ]);
});

test('it renders remaining accounts backed by an instruction argument as plain addresses', async () => {
    // Given an instruction whose remaining accounts are backed by an
    // existing argument — i.e. an array of addresses encoded in the instruction data.
    const node = programNode({
        instructions: [
            instructionNode({
                arguments: [
                    instructionArgumentNode({
                        name: 'extraAccounts',
                        type: arrayTypeNode(publicKeyTypeNode(), prefixedCountNode(numberTypeNode('u8'))),
                    }),
                ],
                name: 'myInstruction',
                remainingAccounts: [
                    instructionRemainingAccountsNode(argumentValueNode('extraAccounts'), { isSigner: true }),
                ],
            }),
        ],
        name: 'myProgram',
        publicKey: '1111',
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the argument to keep its data type in the input.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        "extraAccounts: MyInstructionInstructionDataArgs['extraAccounts'];",
    ]);

    // And we expect the remaining accounts to be derived from the IDL flags alone.
    await renderMapContains(renderMap, 'instructions/myInstruction.ts', [
        "const remainingAccounts: AccountMeta[] = args.extraAccounts.map( (value) => ({ address: getAddressFromResolvedInstructionAccount('extraAccounts', value), role: AccountRole.READONLY_SIGNER }) );",
    ]);
    // And we expect the account meta helper to not be declared nor imported since it is not used.
    await renderMapDoesNotContain(renderMap, 'instructions/myInstruction.ts', ['getAccountMeta']);
});

test('it fails loudly on instruction input default values it cannot render', () => {
    // Given an instruction account defaulting to an injected value, which this renderer does not support yet.
    const defaultValue = injectedValueNode({ key: 'authority' });
    const node = programNode({
        instructions: [
            instructionNode({
                accounts: [
                    instructionAccountNode({ defaultValue, isSigner: false, isWritable: false, name: 'authority' }),
                ],
                name: 'increment',
            }),
        ],
        name: 'counter',
        publicKey: '1111',
    });

    // Then rendering fails at generation time with a clear error.
    expect(() => visit(node, getRenderMapVisitor())).toThrow(
        new CodamaError(CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE, { kind: 'injectedValueNode', node: defaultValue }),
    );
});
