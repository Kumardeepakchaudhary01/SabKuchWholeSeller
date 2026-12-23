import { randomBytes } from 'node:crypto';

import { DomainError } from './errors';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UUID_V4_OR_V7_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type EntityId = string & { readonly __entityId: unique symbol };
export type IdempotencyKey = string & { readonly __idempotencyKey: unique symbol };

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function isUuidV7(value: string): boolean {
  return isUuid(value) && value[14] === '7';
}

export function createUuidV7(nowMs: number = Date.now()): string {
  const bytes = randomBytes(16);
  const timestamp = BigInt(nowMs);

  bytes[0] = Number((timestamp >> 40n) & 0xffn);
  bytes[1] = Number((timestamp >> 32n) & 0xffn);
  bytes[2] = Number((timestamp >> 24n) & 0xffn);
  bytes[3] = Number((timestamp >> 16n) & 0xffn);
  bytes[4] = Number((timestamp >> 8n) & 0xffn);
  bytes[5] = Number(timestamp & 0xffn);
  bytes[6] = (bytes[6]! & 0x0f) | 0x70;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;

  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function parseEntityId(value: string): EntityId {
  if (!isUuidV7(value)) {
    throw new DomainError('ID.INVALID', 'Internal identifiers must be UUIDv7.', {
      errorClass: 'VALIDATION',
    });
  }
  return value as EntityId;
}

export function parseIdempotencyKey(value: string): IdempotencyKey {
  if (value.length > 64 || !UUID_V4_OR_V7_PATTERN.test(value)) {
    throw new DomainError(
      'IDEMPOTENCY.KEY_INVALID',
      'Idempotency-Key must be a canonical UUIDv4 or UUIDv7 string of at most 64 characters.',
      { errorClass: 'VALIDATION' },
    );
  }
  return value as IdempotencyKey;
}
