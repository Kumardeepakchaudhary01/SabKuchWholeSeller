import { canonicalJson } from './canonical-json';
import { hashPayload } from './events';

describe('canonicalJson', () => {
  it('sorts object keys so equivalent payloads hash identically', () => {
    expect(canonicalJson({ b: 2, a: 1 })).toBe(canonicalJson({ a: 1, b: 2 }));
    expect(hashPayload({ b: 2, a: 1 })).toBe(hashPayload({ a: 1, b: 2 }));
  });
});
