import { definedTypeNode, fixedSizeTypeNode, numberTypeNode, sizePrefixTypeNode, stringTypeNode } from '@codama/nodes';
import { visit } from '@codama/visitors-core';
import { test } from 'vitest';

import { getRenderMapVisitor } from '../../src';
import { renderMapContains, renderMapContainsImports } from '../_setup';

test('it renders size prefix codecs', async () => {
    // Given the following node.
    const node = definedTypeNode({
        name: 'myType',
        type: sizePrefixTypeNode(stringTypeNode('utf8'), numberTypeNode('u32')),
    });

    // When we render it.
    const renderMap = visit(node, getRenderMapVisitor());

    // Then we expect the following types and codecs to be exported.
    await renderMapContains(renderMap, 'types/myType.ts', [
        'export type MyType = string',
        'addEncoderSizePrefix( getUtf8Encoder() , getU32Encoder() )',
        'addDecoderSizePrefix( getUtf8Decoder({ ignoreBOM: true, removeNullCharacters: false }) , getU32Decoder() )',
    ]);

    // And we expect the following codec imports.
    await renderMapContainsImports(renderMap, 'types/myType.ts', {
        '@solana/kit': ['addEncoderSizePrefix', 'addDecoderSizePrefix'],
    });
});

test('it preserves padding behavior for fixed-size strings inside a size prefix', async () => {
    const node = definedTypeNode({
        name: 'myType',
        type: sizePrefixTypeNode(fixedSizeTypeNode(stringTypeNode('utf8'), 10), numberTypeNode('u32')),
    });

    await renderMapContains(
        visit(node, getRenderMapVisitor()),
        'types/myType.ts',
        'addDecoderSizePrefix( fixDecoderSize(getUtf8Decoder(), 10), getU32Decoder() )',
    );
});

test('it does not change the decoder options of length-prefixed non-UTF-8 strings', async () => {
    const node = definedTypeNode({
        name: 'myType',
        type: sizePrefixTypeNode(stringTypeNode('base58'), numberTypeNode('u32')),
    });

    await renderMapContains(
        visit(node, getRenderMapVisitor()),
        'types/myType.ts',
        'addDecoderSizePrefix( getBase58Decoder(), getU32Decoder() )',
    );
});
