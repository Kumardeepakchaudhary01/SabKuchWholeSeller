import { createHash } from 'node:crypto';

import { canonicalJson } from './canonical-json';
import { DomainError } from './errors';
import { createUuidV7, isUuidV7 } from './ids';

export interface DomainEvent<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  eventId: string;
  eventType: string;
  schemaVersion: number;
  occurredAt: string;
  recordedAt: string;
  aggregateType: string;
  aggregateId: string;
  aggregateVersion: number;
  correlationId: string;
  causationId: string | null;
  tenantId: string | null;
  actorRef: string;
  producer: string;
  payload: TPayload;
  payloadHash: string;
}

export function hashPayload(payload: Record<string, unknown>): string {
  return createHash('sha256').update(canonicalJson(payload)).digest('hex');
}

export function createDomainEvent<TPayload extends Record<string, unknown>>(input: {
  eventType: string;
  schemaVersion: number;
  occurredAt: Date;
  recordedAt: Date;
  aggregateType: string;
  aggregateId: string;
  aggregateVersion: number;
  correlationId: string;
  causationId?: string | null;
  tenantId?: string | null;
  actorRef: string;
  producer: string;
  payload: TPayload;
  eventId?: string;
}): DomainEvent<TPayload> {
  const eventId = input.eventId ?? createUuidV7(input.recordedAt.getTime());
  if (!isUuidV7(eventId) || !isUuidV7(input.aggregateId)) {
    throw new DomainError('EVENT.INVALID_ID', 'Domain events require UUIDv7 identifiers.', {
      errorClass: 'VALIDATION',
    });
  }
  if (input.schemaVersion < 1 || input.aggregateVersion < 1) {
    throw new DomainError(
      'EVENT.INVALID_VERSION',
      'Event schema and aggregate versions must be >= 1.',
      {
        errorClass: 'VALIDATION',
      },
    );
  }

  return {
    eventId,
    eventType: input.eventType,
    schemaVersion: input.schemaVersion,
    occurredAt: input.occurredAt.toISOString(),
    recordedAt: input.recordedAt.toISOString(),
    aggregateType: input.aggregateType,
    aggregateId: input.aggregateId,
    aggregateVersion: input.aggregateVersion,
    correlationId: input.correlationId,
    causationId: input.causationId ?? null,
    tenantId: input.tenantId ?? null,
    actorRef: input.actorRef,
    producer: input.producer,
    payload: input.payload,
    payloadHash: hashPayload(input.payload),
  };
}
