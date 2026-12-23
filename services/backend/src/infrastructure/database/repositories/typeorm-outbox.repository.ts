import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type {
  ClaimedOutboxEvent,
  OutboxEventRecord,
  OutboxRepository,
} from '../../../modules/platform/domain/platform.ports';
import { OutboxEventEntity } from '../entities/outbox-event.entity';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

@Injectable()
export class TypeOrmOutboxRepository implements OutboxRepository {
  constructor(
    private readonly dataSource: DataSource,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async insert(event: OutboxEventRecord): Promise<void> {
    const manager = this.manager();
    const row = manager.create(OutboxEventEntity, {
      ...event,
      publishStatus: 'PENDING',
      publishAttempts: 0,
      nextAttemptAt: event.recordedAt,
      leaseOwner: null,
      leaseExpiresAt: null,
      publishedAt: null,
      lastError: null,
      createdAt: event.recordedAt,
    });
    await manager.save(row);
  }

  async findById(eventId: string): Promise<OutboxEventRecord | null> {
    const row = await this.manager().findOne(OutboxEventEntity, { where: { eventId } });
    return row ? toRecord(row) : null;
  }

  async claimBatch(
    owner: string,
    limit: number,
    leaseMs: number,
    now: Date,
  ): Promise<ClaimedOutboxEvent[]> {
    const leaseExpiresAt = new Date(now.getTime() + leaseMs);
    const rows = returningRows(
      await this.dataSource.query(
        `
        WITH claimed AS (
          SELECT event_id
          FROM platform.outbox_event
          WHERE publish_status IN ('PENDING', 'FAILED', 'LEASED')
            AND next_attempt_at <= $1
            AND (lease_expires_at IS NULL OR lease_expires_at < $1 OR publish_status <> 'LEASED')
          ORDER BY next_attempt_at, created_at
          FOR UPDATE SKIP LOCKED
          LIMIT $2
        )
        UPDATE platform.outbox_event AS target
        SET publish_status = 'LEASED',
            lease_owner = $3,
            lease_expires_at = $4
        FROM claimed
        WHERE target.event_id = claimed.event_id
        RETURNING target.*
      `,
        [now, limit, owner, leaseExpiresAt],
      ),
    );

    return rows.map((row) => ({
      ...toRecordFromRaw(row),
      publishAttempts: Number(row.publish_attempts ?? 0),
    }));
  }

  async markPublished(eventId: string, publishedAt: Date): Promise<void> {
    await this.dataSource.query(
      `
        UPDATE platform.outbox_event
        SET publish_status = 'PUBLISHED',
            published_at = $2,
            lease_owner = NULL,
            lease_expires_at = NULL,
            last_error = NULL
        WHERE event_id = $1
      `,
      [eventId, publishedAt],
    );
  }

  async markFailed(input: {
    eventId: string;
    attempts: number;
    nextAttemptAt: Date;
    lastError: string;
  }): Promise<void> {
    await this.dataSource.query(
      `
        UPDATE platform.outbox_event
        SET publish_status = 'FAILED',
            publish_attempts = $2,
            next_attempt_at = $3,
            last_error = $4,
            lease_owner = NULL,
            lease_expires_at = NULL
        WHERE event_id = $1
      `,
      [input.eventId, input.attempts, input.nextAttemptAt, input.lastError],
    );
  }

  private manager() {
    return this.unitOfWork.getQueryRunner()?.manager ?? this.dataSource.manager;
  }
}

function returningRows(result: unknown): Array<Record<string, unknown>> {
  if (
    Array.isArray(result) &&
    result.length === 2 &&
    Array.isArray(result[0]) &&
    typeof result[1] === 'number'
  ) {
    return result[0] as Array<Record<string, unknown>>;
  }
  return Array.isArray(result) ? (result as Array<Record<string, unknown>>) : [];
}

function toRecord(row: OutboxEventEntity): OutboxEventRecord {
  return {
    eventId: row.eventId,
    eventType: row.eventType,
    schemaVersion: row.schemaVersion,
    occurredAt: row.occurredAt,
    recordedAt: row.recordedAt,
    aggregateType: row.aggregateType,
    aggregateId: row.aggregateId,
    aggregateVersion: row.aggregateVersion,
    correlationId: row.correlationId,
    causationId: row.causationId,
    tenantId: row.tenantId,
    actorRef: row.actorRef,
    producer: row.producer,
    payload: row.payload,
    payloadHash: row.payloadHash,
  };
}

function toRecordFromRaw(row: Record<string, unknown>): OutboxEventRecord {
  return {
    eventId: String(row.event_id),
    eventType: String(row.event_type),
    schemaVersion: Number(row.schema_version),
    occurredAt: new Date(String(row.occurred_at)),
    recordedAt: new Date(String(row.recorded_at)),
    aggregateType: String(row.aggregate_type),
    aggregateId: String(row.aggregate_id),
    aggregateVersion: BigInt(String(row.aggregate_version)),
    correlationId: String(row.correlation_id),
    causationId:
      row.causation_id === null || row.causation_id === undefined ? null : String(row.causation_id),
    tenantId: row.tenant_id === null || row.tenant_id === undefined ? null : String(row.tenant_id),
    actorRef: String(row.actor_ref),
    producer: String(row.producer),
    payload: (row.payload ?? {}) as Record<string, unknown>,
    payloadHash: String(row.payload_hash),
  };
}
