import { createDomainEvent, createUuidV7 } from '@sabkuch/domain-kernel';
import { Client } from 'pg';
import { DataSource } from 'typeorm';

import { TypeOrmAuditEventRepository } from '../../infrastructure/database/repositories/typeorm-audit-event.repository';
import { TypeOrmConsumerInboxRepository } from '../../infrastructure/database/repositories/typeorm-consumer-inbox.repository';
import { TypeOrmOutboxRepository } from '../../infrastructure/database/repositories/typeorm-outbox.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { createTypeOrmOptions } from '../../infrastructure/database/typeorm-options';
import { LocalEventPublisher } from '../../infrastructure/messaging/local-event-publisher';
import { AuditWriter } from '../../modules/platform/application/audit-writer.service';
import { IdempotentConsumer } from '../../modules/platform/application/idempotent-consumer.service';
import { OutboxDispatcher } from '../../modules/platform/application/outbox-dispatcher.service';
import { OutboxRecorder } from '../../modules/platform/application/outbox-recorder.service';
import { loadLocalEnv } from '../load-local-env';

describe('audit writer and outbox dispatcher', () => {
  let dataSource: DataSource;
  let unitOfWork: TypeOrmUnitOfWork;

  beforeAll(async () => {
    loadLocalEnv();
    dataSource = new DataSource(createTypeOrmOptions(process.env.DATABASE_MIGRATION_URL!));
    await dataSource.initialize();
    await dataSource.runMigrations({ transaction: 'all' });
    unitOfWork = new TypeOrmUnitOfWork(dataSource);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('writes append-only audit rows with request context and hash chain', async () => {
    const writer = new AuditWriter(
      new TypeOrmAuditEventRepository(dataSource, unitOfWork),
      unitOfWork,
    );
    const requestId = createUuidV7();
    const firstId = await writer.append({
      eventType: 'platform.config.changed',
      actorId: 'system:test',
      actorRole: 'platform',
      action: 'foundation.test',
      targetType: 'platform',
      targetId: 'm3',
      purposeCode: 'ops',
      reasonCode: 'test',
      requestId,
      correlationId: requestId,
      traceId: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      outcome: 'SUCCESS',
    });
    const secondId = await writer.append({
      eventType: 'platform.config.changed',
      actorId: 'system:test',
      actorRole: 'platform',
      action: 'foundation.test',
      targetType: 'platform',
      targetId: 'm3',
      purposeCode: 'ops',
      reasonCode: 'test',
      requestId,
      correlationId: requestId,
      outcome: 'SUCCESS',
    });

    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      const rows = await client.query<{
        audit_event_id: string;
        previous_hash: string | null;
        event_hash: string;
        request_id: string;
      }>(
        `SELECT audit_event_id, previous_hash, event_hash, request_id
         FROM audit.audit_event
         WHERE audit_event_id IN ($1, $2)
         ORDER BY occurred_at, audit_event_id`,
        [firstId, secondId],
      );
      expect(rows.rows).toHaveLength(2);
      expect(rows.rows[1]?.previous_hash).toBe(rows.rows[0]?.event_hash);
      expect(rows.rows[0]?.request_id).toBe(requestId);

      await expect(
        client.query(`DELETE FROM audit.audit_event WHERE audit_event_id = $1`, [firstId]),
      ).rejects.toThrow(/append-only|permission denied/i);
    } finally {
      await client.end();
    }
  });

  it('records outbox events only inside a transaction and rolls them back with the unit of work', async () => {
    const recorder = new OutboxRecorder(
      new TypeOrmOutboxRepository(dataSource, unitOfWork),
      unitOfWork,
    );
    await expect(
      recorder.record({
        eventType: 'platform.foundation.tested',
        schemaVersion: 1,
        occurredAt: new Date(),
        recordedAt: new Date(),
        aggregateType: 'Platform',
        aggregateId: createUuidV7(),
        aggregateVersion: 1,
        correlationId: createUuidV7(),
        actorRef: 'system:test',
        producer: 'platform',
        payload: { ok: true },
      }),
    ).rejects.toThrow(/owning database transaction/);

    const aggregateId = createUuidV7();
    await expect(
      unitOfWork.runInTransaction(async () => {
        await recorder.record({
          eventType: 'platform.foundation.tested',
          schemaVersion: 1,
          occurredAt: new Date(),
          recordedAt: new Date(),
          aggregateType: 'Platform',
          aggregateId,
          aggregateVersion: 1,
          correlationId: createUuidV7(),
          actorRef: 'system:test',
          producer: 'platform',
          payload: { rollback: true },
        });
        throw new Error('force rollback');
      }),
    ).rejects.toThrow('force rollback');

    const remaining = await dataSource.query(
      `SELECT event_id FROM platform.outbox_event WHERE aggregate_id = $1`,
      [aggregateId],
    );
    expect(remaining).toHaveLength(0);
  });

  it('retries failed publishes and ignores duplicate consumer delivery', async () => {
    const outbox = new TypeOrmOutboxRepository(dataSource, unitOfWork);
    const recorder = new OutboxRecorder(outbox, unitOfWork);
    const publisher = new LocalEventPublisher();
    const dispatcher = new OutboxDispatcher(outbox, publisher, 'test-dispatcher');
    const consumer = new IdempotentConsumer(
      new TypeOrmConsumerInboxRepository(dataSource, unitOfWork),
      unitOfWork,
    );

    await dataSource.query(
      `UPDATE platform.outbox_event SET publish_status = 'PUBLISHED', published_at = now() WHERE publish_status <> 'PUBLISHED'`,
    );

    const event = await unitOfWork.runInTransaction(() =>
      recorder.record({
        eventType: 'platform.foundation.tested',
        schemaVersion: 1,
        occurredAt: new Date(),
        recordedAt: new Date(),
        aggregateType: 'Platform',
        aggregateId: createUuidV7(),
        aggregateVersion: 1,
        correlationId: createUuidV7(),
        actorRef: 'system:test',
        producer: 'platform',
        payload: { dispatch: true },
      }),
    );

    publisher.failNext = true;
    expect(await dispatcher.dispatchOnce(new Date(), 10)).toBe(0);

    const failed = await dataSource.query(
      `SELECT publish_status, publish_attempts FROM platform.outbox_event WHERE event_id = $1`,
      [event.eventId],
    );
    expect(failed[0]?.publish_status).toBe('FAILED');
    expect(Number(failed[0]?.publish_attempts)).toBe(1);

    await dataSource.query(
      `UPDATE platform.outbox_event SET next_attempt_at = now() - interval '1 second' WHERE event_id = $1`,
      [event.eventId],
    );
    expect(await dispatcher.dispatchOnce(new Date(), 10)).toBeGreaterThanOrEqual(1);

    let handled = 0;
    const envelope = createDomainEvent({
      eventId: event.eventId,
      eventType: event.eventType,
      schemaVersion: event.schemaVersion,
      occurredAt: new Date(event.occurredAt),
      recordedAt: new Date(event.recordedAt),
      aggregateType: event.aggregateType,
      aggregateId: event.aggregateId,
      aggregateVersion: event.aggregateVersion,
      correlationId: event.correlationId,
      actorRef: event.actorRef,
      producer: event.producer,
      payload: event.payload,
    });
    expect(
      await consumer.consume('platform-test', envelope, async () => {
        handled += 1;
      }),
    ).toBe('processed');
    expect(
      await consumer.consume('platform-test', envelope, async () => {
        handled += 1;
      }),
    ).toBe('duplicate');
    expect(handled).toBe(1);
  });
});
