import { DomainError } from './errors';
import { createUuidV7, isUuid, isUuidV7, parseEntityId, parseIdempotencyKey } from './ids';

describe('createUuidV7', () => {
  it('returns a UUID with version 7 and RFC variant bits', () => {
    const id = createUuidV7(1_735_000_000_000);
    expect(isUuid(id)).toBe(true);
    expect(isUuidV7(id)).toBe(true);
    expect(id[14]).toBe('7');
    expect(['8', '9', 'a', 'b']).toContain(id[19]);
  });
});

describe('parseEntityId', () => {
  it('accepts UUIDv7 and rejects other values', () => {
    const id = createUuidV7();
    expect(parseEntityId(id)).toBe(id);
    expect(() => parseEntityId('not-a-uuid')).toThrow(DomainError);
    expect(() => parseEntityId('550e8400-e29b-41d4-a716-446655440000')).toThrow(DomainError);
  });
});

describe('parseIdempotencyKey', () => {
  it('accepts canonical UUIDv4 or UUIDv7 and rejects oversized or malformed keys', () => {
    expect(parseIdempotencyKey('550e8400-e29b-41d4-a716-446655440000')).toBe(
      '550e8400-e29b-41d4-a716-446655440000',
    );
    expect(parseIdempotencyKey(createUuidV7())).toHaveLength(36);
    expect(() => parseIdempotencyKey('short')).toThrow(DomainError);
    expect(() => parseIdempotencyKey(`${createUuidV7()}extra`)).toThrow(DomainError);
  });
});
