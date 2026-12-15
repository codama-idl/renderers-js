import { isDataEnum, isNode, TypeNode } from '@codama/nodes';

import { Fragment, fragment, getInnerTypeNode, getStringLiteral, mergeFragments, RenderScope, use } from '../utils';

export function getTypeDiscriminatedUnionHelpersFragment(
    scope: Pick<RenderScope, 'nameApi' | 'unwrapSingleItemEnumTuples'> & { name: string; typeNode: TypeNode },
): Fragment | undefined {
    const { name, typeNode, nameApi, unwrapSingleItemEnumTuples } = scope;
    const isDiscriminatedUnion = isNode(typeNode, 'enumTypeNode') && isDataEnum(typeNode);
    if (!isDiscriminatedUnion) return;

    const functionName = nameApi.discriminatedUnionFunction(name);
    const isDiscriminatedUnionFunctionName = nameApi.isDiscriminatedUnionFunction(name);
    const discriminatorName = nameApi.discriminatedUnionDiscriminator(name);
    const strictName = nameApi.dataType(name);
    const looseName = nameApi.dataArgsType(name);

    const getVariantContentType = use('type GetDiscriminatedUnionVariantContent', 'solanaCodecsDataStructures');
    const getVariantType = use('type GetDiscriminatedUnionVariant', 'solanaCodecsDataStructures');
    const variants = (typeNode.variants ?? []).map(variant => ({
        name: nameApi.discriminatedUnionVariant(variant.name),
        unwrapTuple:
            unwrapSingleItemEnumTuples &&
            isNode(variant, 'enumTupleVariantTypeNode') &&
            getInnerTypeNode(variant.tuple).items?.length === 1,
        variant,
    }));
    const variantSignatures = mergeFragments(
        variants.map(({ name: variantName, unwrapTuple, variant }) => {
            if (isNode(variant, 'enumStructVariantTypeNode')) {
                return fragment`export function ${functionName}(kind: '${variantName}', data: ${getVariantContentType}<${looseName}, '${discriminatorName}', '${variantName}'>): ${getVariantType}<${looseName}, '${discriminatorName}', '${variantName}'>;`;
            }
            if (isNode(variant, 'enumTupleVariantTypeNode')) {
                return fragment`export function ${functionName}(kind: '${variantName}', data: ${getVariantContentType}<${looseName}, '${discriminatorName}', '${variantName}'>['fields']${unwrapTuple ? '[0]' : ''}): ${getVariantType}<${looseName}, '${discriminatorName}', '${variantName}'>;`;
            }
            return fragment`export function ${functionName}(kind: '${variantName}'): ${getVariantType}<${looseName}, '${discriminatorName}', '${variantName}'>;`;
        }),
        cs => (cs.length > 0 ? `${cs.join('\n')}\n` : ''),
    );

    // Check the variant, not Array.isArray(data): the single item can be an array itself.
    const singleTupleCases = variants
        .filter(variant => variant.unwrapTuple)
        .map(variant => `kind === ${getStringLiteral(variant.name)}`)
        .join(' || ');
    const singleTupleBranch = singleTupleCases
        ? `  if (${singleTupleCases}) return { ${discriminatorName}: kind, fields: [data] };\n`
        : '';

    return fragment`// Data Enum Helpers.
${variantSignatures}export function ${functionName}<K extends ${looseName}['${discriminatorName}'], Data>(kind: K, data?: Data) {
${singleTupleBranch}  return Array.isArray(data) ? { ${discriminatorName}: kind, fields: data } : { ${discriminatorName}: kind, ...(data ?? {}) };
}

export function ${isDiscriminatedUnionFunctionName}<K extends ${strictName}['${discriminatorName}']>(kind: K, value: ${strictName}): value is ${strictName} & { ${discriminatorName}: K } {
  return value.${discriminatorName} === kind;
};
`;
}
