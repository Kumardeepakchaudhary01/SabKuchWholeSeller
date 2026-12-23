import type { ValueTransformer } from 'typeorm';

export const bigintTransformer: ValueTransformer = {
  to: (value?: bigint | null): string | null =>
    value === undefined || value === null ? null : value.toString(),
  from: (value?: string | null): bigint | null =>
    value === undefined || value === null ? null : BigInt(value),
};
