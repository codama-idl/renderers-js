import { CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE, CodamaError } from '@codama/errors';
import {
    camelCase,
    InstructionInputValueNode,
    InstructionNode,
    isNode,
    isNodeFilter,
    OptionalAccountStrategy,
    PdaNode,
} from '@codama/nodes';
import { mapFragmentContent, setFragmentContent } from '@codama/renderers-core';
import {
    findProgramNodeFromPath,
    getLastNodeFromPath,
    NodePath,
    pipe,
    ResolvedInstructionInput,
    visit,
} from '@codama/visitors-core';

import {
    addFragmentFeatures,
    addFragmentImports,
    fragment,
    Fragment,
    getInputDefaultValue,
    getInputResolver,
    getStringLiteral,
    hasInputDefault,
    type InstructionResolver,
    isAsyncInput,
    isAsyncResolver,
    mergeFragments,
    RenderScope,
    use,
} from '../utils';

export function getInstructionInputDefaultFragment(
    scope: Pick<RenderScope, 'asyncResolvers' | 'getImportFrom' | 'linkables' | 'nameApi' | 'typeManifestVisitor'> & {
        input: ResolvedInstructionInput;
        instructionPath: NodePath<InstructionNode>;
        optionalAccountStrategy: OptionalAccountStrategy;
        useAsync: boolean;
    },
): Fragment {
    const {
        input,
        instructionPath,
        optionalAccountStrategy,
        asyncResolvers,
        useAsync,
        nameApi,
        linkables,
        typeManifestVisitor,
        getImportFrom,
    } = scope;
    if (!hasInputDefault(input)) {
        return fragment``;
    }

    if (!useAsync && isAsyncInput(input, asyncResolvers)) {
        return fragment``;
    }

    const resolver = getInputResolver(input);
    const defaultFragment = (renderedValue: Fragment, isWritable?: boolean): Fragment => {
        const inputName = camelCase(input.name);
        if (input.kind === 'instructionAccountNode' && resolver) {
            return fragment`accounts.${inputName} = { ...accounts.${inputName}, ...${renderedValue} };`;
        }
        if (input.kind === 'instructionAccountNode' && isWritable === undefined) {
            return fragment`accounts.${inputName}.value = ${renderedValue};`;
        }
        if (input.kind === 'instructionAccountNode') {
            return fragment`accounts.${inputName}.value = ${renderedValue};\naccounts.${inputName}.isWritable = ${isWritable ? 'true' : 'false'}`;
        }
        return fragment`args.${inputName} = ${renderedValue};`;
    };

    const getNonNullResolvedInstructionInput = use('getNonNullResolvedInstructionInput', 'solanaProgramClientCore');
    const getResolvedInstructionAccountAsTransactionSigner = use(
        'getResolvedInstructionAccountAsTransactionSigner',
        'solanaProgramClientCore',
    );
    const getAddressFromResolvedInstructionAccount = use(
        'getAddressFromResolvedInstructionAccount',
        'solanaProgramClientCore',
    );
    const getResolvedInstructionAccountAsProgramDerivedAddress = use(
        'getResolvedInstructionAccountAsProgramDerivedAddress',
        'solanaProgramClientCore',
    );
    const addressType = use('type Address', 'solanaAddresses');

    // Resolved inputs delegate their whole value to a resolver function.
    if (resolver) {
        const resolverFunction = use(nameApi.resolverFunction(resolver.name), getImportFrom(resolver));
        const resolverAwait = useAsync && isAsyncResolver(resolver.name, asyncResolvers) ? 'await ' : '';
        const resolverScope = getResolverCallScope(input.name, resolver.dependsOn);
        return pipe(defaultFragment(fragment`${resolverAwait}${resolverFunction}(${resolverScope})`), f =>
            addFragmentFeatures(f, ['instruction:resolverScopeVariable']),
        );
    }

    const defaultValue = getInputDefaultValue(input)!;
    switch (defaultValue.kind) {
        case 'accountValueNode':
            const name = camelCase(defaultValue.name);
            if (input.kind === 'instructionAccountNode' && input.resolvedIsSigner && !input.isSigner) {
                return defaultFragment(
                    fragment`${getResolvedInstructionAccountAsTransactionSigner}("${name}", accounts.${name}.value).address`,
                );
            }
            if (input.kind === 'instructionAccountNode') {
                return defaultFragment(
                    fragment`${getNonNullResolvedInstructionInput}("${name}", accounts.${name}.value)`,
                );
            }
            return defaultFragment(
                fragment`${getAddressFromResolvedInstructionAccount}("${name}", accounts.${name}.value)`,
            );

        case 'pdaValueNode':
            let pdaProgramValue: Fragment | undefined;
            if (isNode(defaultValue.programId, 'accountValueNode')) {
                const name = camelCase(defaultValue.programId.name);
                pdaProgramValue = fragment`${getAddressFromResolvedInstructionAccount}("${name}", accounts.${name}.value)`;
            }
            if (isNode(defaultValue.programId, 'argumentValueNode')) {
                const name = camelCase(defaultValue.programId.name);
                pdaProgramValue = fragment`${getAddressFromResolvedInstructionAccount}("${name}", args.${name})`;
            }

            // Inlined PDA value.
            if (isNode(defaultValue.pda, 'pdaNode')) {
                let pdaProgram = fragment`programAddress`;
                if (pdaProgramValue) {
                    pdaProgram = pdaProgramValue;
                } else if (defaultValue.pda.programId) {
                    pdaProgram = fragment`${getStringLiteral(defaultValue.pda.programId)} as ${addressType}<${getStringLiteral(defaultValue.pda.programId)}>`;
                }
                const pdaSeeds = (defaultValue.pda.seeds ?? []).flatMap((seed): Fragment[] => {
                    if (isNode(seed, 'constantPdaSeedNode') && isNode(seed.value, 'programIdValueNode')) {
                        return [fragment`${use('getAddressEncoder', 'solanaAddresses')}().encode(${pdaProgram})`];
                    }
                    if (isNode(seed, 'constantPdaSeedNode') && !isNode(seed.value, 'programIdValueNode')) {
                        const typeManifest = visit(seed.type, typeManifestVisitor);
                        const valueManifest = visit(seed.value, typeManifestVisitor);
                        return [fragment`${typeManifest.encoder}.encode(${valueManifest.value})`];
                    }
                    if (isNode(seed, 'variablePdaSeedNode')) {
                        const typeManifest = visit(seed.type, typeManifestVisitor);
                        const valueSeed = (defaultValue.seeds ?? []).find(
                            s => camelCase(s.name) === camelCase(seed.name),
                        )?.value;
                        if (!valueSeed) return [];
                        if (isNode(valueSeed, 'accountValueNode')) {
                            const name = camelCase(valueSeed.name);
                            return [
                                fragment`${typeManifest.encoder}.encode(${getAddressFromResolvedInstructionAccount}("${name}", accounts.${name}.value))`,
                            ];
                        }
                        if (isNode(valueSeed, 'argumentValueNode')) {
                            const name = camelCase(valueSeed.name);
                            return [
                                fragment`${typeManifest.encoder}.encode(${getNonNullResolvedInstructionInput}("${name}", args.${name}))`,
                            ];
                        }
                        const valueManifest = visit(valueSeed, typeManifestVisitor);
                        return [fragment`${typeManifest.encoder}.encode(${valueManifest.value})`];
                    }
                    return [];
                });
                const getProgramDerivedAddress = use('getProgramDerivedAddress', 'solanaAddresses');
                const programAddress =
                    pdaProgram.content === 'programAddress' ? pdaProgram : fragment`programAddress: ${pdaProgram}`;
                const seeds = mergeFragments(pdaSeeds, s => s.join(', '));
                return defaultFragment(
                    fragment`await ${getProgramDerivedAddress}({ ${programAddress}, seeds: [${seeds}] })`,
                );
            }

            // Linked PDA value.
            const pdaFunction = use(nameApi.pdaFindFunction(defaultValue.pda.name), getImportFrom(defaultValue.pda));
            const pdaPath = linkables.getPath([...instructionPath, defaultValue.pda]);
            const pdaArgs: Fragment[] = [];
            const pdaSeeds = (defaultValue.seeds ?? []).map((seed): Fragment => {
                const seedName = camelCase(seed.name);
                if (isNode(seed.value, 'accountValueNode')) {
                    const name = camelCase(seed.value.name);
                    return fragment`${seedName}: ${getAddressFromResolvedInstructionAccount}("${name}", accounts.${name}.value)`;
                }
                if (isNode(seed.value, 'argumentValueNode')) {
                    const name = camelCase(seed.value.name);
                    return fragment`${seedName}: ${getNonNullResolvedInstructionInput}("${name}", args.${name})`;
                }
                return pipe(visit(seed.value, typeManifestVisitor).value, f =>
                    mapFragmentContent(f, c => `${seedName}: ${c}`),
                );
            });
            const pdaSeedsFragment = pipe(
                mergeFragments(pdaSeeds, renders => renders.join(', ')),
                f => mapFragmentContent(f, c => `{ ${c} }`),
            );
            if (pdaSeeds.length > 0 || hasVariablePdaSeeds(pdaPath)) {
                pdaArgs.push(pdaSeedsFragment);
            }
            if (pdaProgramValue) {
                pdaArgs.push(fragment`{ programAddress: ${pdaProgramValue} }`);
            } else if (isPdaDerivedFromInstructionProgram(pdaPath, instructionPath)) {
                pdaArgs.push(fragment`{ programAddress }`);
            }
            return defaultFragment(fragment`await ${pdaFunction}(${mergeFragments(pdaArgs, c => c.join(', '))})`);

        case 'publicKeyValueNode':
            return defaultFragment(
                fragment`${getStringLiteral(defaultValue.publicKey)} as ${addressType}<${getStringLiteral(defaultValue.publicKey)}>`,
            );

        case 'programLinkNode':
            const programAddress = use(nameApi.programAddressConstant(defaultValue.name), getImportFrom(defaultValue));
            return defaultFragment(programAddress, false);

        case 'programIdValueNode':
            if (
                optionalAccountStrategy === 'programId' &&
                input.kind === 'instructionAccountNode' &&
                input.isOptional
            ) {
                return fragment``;
            }
            return defaultFragment(fragment`programAddress`, false);

        case 'identityValueNode':
        case 'payerValueNode':
            return fragment``;

        case 'accountBumpValueNode':
            return defaultFragment(
                fragment`${getResolvedInstructionAccountAsProgramDerivedAddress}("${camelCase(defaultValue.name)}", accounts.${camelCase(defaultValue.name)}.value)[1]`,
            );

        case 'argumentValueNode':
            return defaultFragment(
                fragment`${getNonNullResolvedInstructionInput}("${camelCase(defaultValue.name)}", args.${camelCase(defaultValue.name)})`,
            );

        case 'conditionalValueNode':
            const ifTrueRenderer = renderNestedInstructionDefault({
                ...scope,
                defaultValue: defaultValue.ifTrue,
            });
            const ifFalseRenderer = renderNestedInstructionDefault({
                ...scope,
                defaultValue: defaultValue.ifFalse,
            });
            if (!ifTrueRenderer && !ifFalseRenderer) {
                return fragment``;
            }
            let conditionalFragment = fragment``;
            if (ifTrueRenderer) {
                conditionalFragment = mergeFragments([conditionalFragment, ifTrueRenderer], c => c[0]);
            }
            if (ifFalseRenderer) {
                conditionalFragment = mergeFragments([conditionalFragment, ifFalseRenderer], c => c[0]);
            }
            const negatedCondition = !ifTrueRenderer;
            let condition = 'true';

            if (isNode(defaultValue.condition, 'resolverValueNode')) {
                const conditionalResolverFunction = nameApi.resolverFunction(defaultValue.condition.name);
                const module = getImportFrom(defaultValue.condition);
                conditionalFragment = pipe(
                    conditionalFragment,
                    f => addFragmentImports(f, module, [conditionalResolverFunction]),
                    f => addFragmentFeatures(f, ['instruction:resolverScopeVariable']),
                );
                const conditionalResolverAwait =
                    useAsync && isAsyncResolver(defaultValue.condition.name, asyncResolvers) ? 'await ' : '';
                const resolverScope = getResolverCallScope(input.name, defaultValue.condition.dependsOn ?? []);
                condition = `${conditionalResolverAwait}${conditionalResolverFunction}(${resolverScope})`;
                condition = negatedCondition ? `!${condition}` : condition;
            } else {
                const comparedInputName = isNode(defaultValue.condition, 'accountValueNode')
                    ? `accounts.${camelCase(defaultValue.condition.name)}.value`
                    : `args.${camelCase(defaultValue.condition.name)}`;
                if (defaultValue.value) {
                    const comparedValue = visit(defaultValue.value, typeManifestVisitor).value;
                    conditionalFragment = mergeFragments([conditionalFragment, comparedValue], c => c[0]);
                    const operator = negatedCondition ? '!==' : '===';
                    condition = `${comparedInputName} ${operator} ${comparedValue.content}`;
                } else {
                    condition = negatedCondition ? `!${comparedInputName}` : comparedInputName;
                }
            }

            if (ifTrueRenderer && ifFalseRenderer) {
                return setFragmentContent(
                    conditionalFragment,
                    `if (${condition}) {\n${ifTrueRenderer.content}\n} else {\n${ifFalseRenderer.content}\n}`,
                );
            }

            return setFragmentContent(
                conditionalFragment,
                `if (${condition}) {\n${ifTrueRenderer ? ifTrueRenderer.content : ifFalseRenderer?.content}\n}`,
            );

        case 'accountFieldValueNode':
        case 'injectedValueNode':
            // These contextual value nodes are not yet supported as instruction input defaults by this renderer.
            throw new CodamaError(CODAMA_ERROR__RENDERERS__UNSUPPORTED_NODE, {
                kind: defaultValue.kind,
                node: defaultValue,
            });

        default:
            const valueManifest = visit(defaultValue, typeManifestVisitor).value;
            return defaultFragment(valueManifest);
    }
}

function getResolverCallScope(inputName: string, dependsOn: InstructionResolver['dependsOn']): string {
    const dependencies = dependsOn.map(({ kind, name }) => ({ kind, name: camelCase(name) }));
    // A fresh scope per call preserves the shared accounts and args references,
    // without changing the next call's metadata or narrowing legacy resolver signatures.
    return `Object.assign({}, resolverScope, { dependsOn: ${JSON.stringify(dependencies)}, resolvedInputName: ${getStringLiteral(camelCase(inputName))} } as const)`;
}

function renderNestedInstructionDefault(
    scope: Parameters<typeof getInstructionInputDefaultFragment>[0] & {
        defaultValue: InstructionInputValueNode | undefined;
    },
): Fragment | undefined {
    const { input, defaultValue } = scope;
    if (!defaultValue) return undefined;
    return getInstructionInputDefaultFragment({
        ...scope,
        input: { ...input, defaultValue },
    });
}

/**
 * Whether a linked PDA is derived from the same program as the instruction using it.
 *
 * When it is, the generated find function bakes in that program's address as its default,
 * so the instruction must forward its own — possibly overridden — program address to keep
 * the derivation in sync with the program the instruction is sent to. PDAs owned by another
 * program, or pinned to an explicit program ID, keep their own default instead.
 */
function isPdaDerivedFromInstructionProgram(
    pdaPath: NodePath<PdaNode> | undefined,
    instructionPath: NodePath<InstructionNode>,
): boolean {
    if (!pdaPath || getLastNodeFromPath(pdaPath).programId) return false;
    const pdaProgram = findProgramNodeFromPath(pdaPath);
    const instructionProgram = findProgramNodeFromPath(instructionPath);
    return !!pdaProgram && !!instructionProgram && pdaProgram.name === instructionProgram.name;
}

/**
 * Whether a linked PDA takes a seeds argument on its generated find function.
 *
 * The seeds argument comes first, so it must be rendered — even with no seed values to fill
 * it — for any following argument to land in the right position.
 */
function hasVariablePdaSeeds(pdaPath: NodePath<PdaNode> | undefined): boolean {
    if (!pdaPath) return false;
    return (getLastNodeFromPath(pdaPath).seeds ?? []).some(isNodeFilter('variablePdaSeedNode'));
}
