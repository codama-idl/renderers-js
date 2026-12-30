import { expect, test } from 'vitest';

import { getCreateGuardInstructionDataCodec } from '../src/index.js';

test.skip('it creates a transfer guard', async () => {});

test.each(['a\0b', 'ab', '\0', '\uFEFFa', 'héllo 🌍', ''])('it round-trips length-prefixed Rust strings: %j', text => {
    const codec = getCreateGuardInstructionDataCodec();
    const input = {
        name: text,
        symbol: 'symbol',
        uri: 'uri',
        cpiRule: null,
        transferAmountRule: null,
        additionalFieldsRule: [],
    };
    const encoded = codec.encode(input);
    const decoded = codec.decode(encoded);
    expect(decoded.name).toBe(text);
    expect(decoded.symbol).toBe(input.symbol);
    expect(decoded.uri).toBe(input.uri);
    expect(codec.encode(decoded)).toEqual(encoded);
});
