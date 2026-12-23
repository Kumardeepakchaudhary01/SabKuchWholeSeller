import { createDomainEvent, type DomainEvent } from '@sabkuch/domain-kernel';

import type { UnitOfWork } from '../../../infrastructure/database/unit-of-work';
import type { OutboxRepository } from '../domain/platform.ports';

export class OutboxRecorder {
  constructor(
    private readonly outbox: OutboxRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async record(input: {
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
    payload: Record<string, unknown>;
  }): Promise<DomainEvent> {
    if (!this.unitOfWork.isInTransaction()) {
      throw new Error('Outbox events must be recorded inside the owning database transaction.');
    }

    const event = createDomainEvent(input);
    await this.outbox.insert({
      eventId: event.eventId,
      eventType: event.eventType,
      schemaVersion: event.schemaVersion,
      occurredAt: new Date(event.occurredAt),
      recordedAt: new Date(event.recordedAt),
      aggregateType: event.aggregateType,
      aggregateId: event.aggregateId,
      aggregateVersion: BigInt(event.aggregateVersion),
      correlationId: event.correlationId,
      causationId: event.causationId,
      tenantId: event.tenantId,
      actorRef: event.actorRef,
      producer: event.producer,
      payload: event.payload,
      payloadHash: event.payloadHash,
    });
    return event;
  }
}
