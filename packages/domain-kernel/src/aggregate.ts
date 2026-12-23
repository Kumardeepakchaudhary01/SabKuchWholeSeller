import { DomainError } from './errors';

export interface EntityTimestamps {
  createdAt: Date;
  updatedAt: Date;
}

export interface VersionedAggregate {
  version: bigint;
}

export function nextAggregateVersion(current: bigint): bigint {
  if (current < 1n) {
    throw new DomainError('AGGREGATE.INVALID_VERSION', 'Aggregate version must start at 1.', {
      errorClass: 'VALIDATION',
    });
  }
  return current + 1n;
}
