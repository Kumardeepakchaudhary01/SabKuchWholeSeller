import type { DomainEvent } from '@sabkuch/domain-kernel';

import type { EventPublisher } from '../domain/event-publisher.port';
import type { ClaimedOutboxEvent, OutboxRepository } from '../domain/platform.ports';

export class OutboxDispatcher {
  constructor(
    private readonly outbox: OutboxRepository,
    private readonly publisher: EventPublisher,
    private readonly owner: string,
  ) {}

  async dispatchOnce(now = new Date(), batchSize = 100): Promise<number> {
    const claimed = await this.outbox.claimBatch(this.owner, batchSize, 30_000, now);
    let published = 0;
    for (const event of claimed) {
      try {
        await this.publisher.publish(toDomainEvent(event));
        await this.outbox.markPublished(event.eventId, new Date());
        published += 1;
      } catch (error) {
        const attempts = event.publishAttempts + 1;
        await this.outbox.markFailed({
          eventId: event.eventId,
          attempts,
          nextAttemptAt: new Date(now.getTime() + backoffMs(attempts)),
          lastError: safeError(error),
        });
      }
    }
    return published;
  }
}

export function backoffMs(attempts: number): number {
  const cap = 60_000;
  const base = Math.min(cap, 250 * 2 ** Math.max(0, attempts - 1));
  return Math.floor(Math.random() * base);
}

function toDomainEvent(event: ClaimedOutboxEvent): DomainEvent {
  return {
    eventId: event.eventId,
    eventType: event.eventType,
    schemaVersion: event.schemaVersion,
    occurredAt: event.occurredAt.toISOString(),
    recordedAt: event.recordedAt.toISOString(),
    aggregateType: event.aggregateType,
    aggregateId: event.aggregateId,
    aggregateVersion: Number(event.aggregateVersion),
    correlationId: event.correlationId,
    causationId: event.causationId,
    tenantId: event.tenantId,
    actorRef: event.actorRef,
    producer: event.producer,
    payload: event.payload,
    payloadHash: event.payloadHash,
  };
}

function safeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message.slice(0, 200);
  }
  return 'publish failed';
}
