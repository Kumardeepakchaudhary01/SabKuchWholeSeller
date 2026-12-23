import { createUuidV7 } from '@sabkuch/domain-kernel';
import { Client } from 'pg';
import { DataSource } from 'typeorm';

import { TypeOrmAuditEventRepository } from '../../infrastructure/database/repositories/typeorm-audit-event.repository';
import { TypeOrmFeatureFlagRepository } from '../../infrastructure/database/repositories/typeorm-feature-flag.repository';
import { TypeOrmIdempotencyRepository } from '../../infrastructure/database/repositories/typeorm-idempotency.repository';
import { TypeOrmOutboxRepository } from '../../infrastructure/database/repositories/typeorm-outbox.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { createTypeOrmOptions } from '../../infrastructure/database/typeorm-options';
import { loadLocalEnv } from '../load-local-env';

describe('platform schema constraints and repositories', () => {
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

  it('enforces unique idempotency scope and rejects invalid processing states', async () => {
    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    const key = createUuidV7();
    const firstId = createUuidV7();
    const secondId = createUuidV7();
    try {
      await client.query(
        `INSERT INTO platform.idempotency_record (
           idempotency_id, principal, operation, scope, idempotency_key, request_hash, processing_state, expires_at
         ) VALUES ($1, 'buyer:1', 'checkout.create', 'order', $2, 'hash-a', 'IN_PROGRESS', now() + interval '1 day')`,
        [firstId, key],
      );

      await expect(
        client.query(
          `INSERT INTO platform.idempotency_record (
             idempotency_id, principal, operation, scope, idempotency_key, request_hash, processing_state, expires_at
           ) VALUES ($1, 'buyer:1', 'checkout.create', 'order', $2, 'hash-b', 'IN_PROGRESS', now() + interval '1 day')`,
          [secondId, key],
        ),
      ).rejects.toThrow(/idempotency_record_scope_uidx|duplicate key/i);

      await expect(
        client.query(
          `INSERT INTO platform.idempotency_record (
             idempotency_id, principal, operation, scope, idempotency_key, request_hash, processing_state, expires_at
           ) VALUES ($1, 'buyer:1', 'checkout.create', 'order', $2, 'hash-c', 'DONE', now() + interval '1 day')`,
          [createUuidV7(), createUuidV7()],
        ),
      ).rejects.toThrow(/processing_state|check/i);
    } finally {
      await client.end();
    }
  });

  it('keeps live feature flags disabled and fails closed for missing flags', async () => {
    const flags = new TypeOrmFeatureFlagRepository(dataSource, unitOfWork);
    const payments = await flags.findByKey('PAYMENTS_LIVE_ENABLED');
    expect(payments?.enabled).toBe(false);
    expect(await flags.findByKey('NOT_A_REAL_FLAG')).toBeNull();
  });

  it('persists outbox and idempotency records through repositories', async () => {
    const outbox = new TypeOrmOutboxRepository(dataSource, unitOfWork);
    const idempotency = new TypeOrmIdempotencyRepository(dataSource, unitOfWork);
    const eventId = createUuidV7();
    const aggregateId = createUuidV7();
    const now = new Date();

    await outbox.insert({
      eventId,
      eventType: 'platform.feature_flag.changed',
      schemaVersion: 1,
      occurredAt: now,
      recordedAt: now,
      aggregateType: 'FeatureFlag',
      aggregateId,
      aggregateVersion: 1n,
      correlationId: createUuidV7(),
      causationId: null,
      tenantId: null,
      actorRef: 'system:test',
      producer: 'platform',
      payload: { flagKey: 'COMMERCE_LIVE_ENABLED' },
      payloadHash: 'abc',
    });

    const stored = await outbox.findById(eventId);
    expect(stored?.eventType).toBe('platform.feature_flag.changed');

    const idempotencyId = createUuidV7();
    const idempotencyKey = createUuidV7();
    await idempotency.insert({
      idempotencyId,
      principal: 'buyer:test',
      operation: 'platform.noop',
      scope: 'test',
      idempotencyKey,
      requestHash: 'hash-1',
      processingState: 'SUCCEEDED',
      responseStatus: 201,
      resourceRef: eventId,
      correlationId: createUuidV7(),
      responseBody: { id: eventId },
      expiresAt: new Date(Date.now() + 86_400_000),
    });
    const found = await idempotency.findByScope(
      'buyer:test',
      'platform.noop',
      'test',
      idempotencyKey,
    );
    expect(found?.requestHash).toBe('hash-1');
  });

  it('rolls back a failed transaction and keeps audit rows append-only', async () => {
    const outbox = new TypeOrmOutboxRepository(dataSource, unitOfWork);
    const audit = new TypeOrmAuditEventRepository(dataSource, unitOfWork);
    const eventId = createUuidV7();
    const now = new Date();

    await expect(
      unitOfWork.runInTransaction(async () => {
        await outbox.insert({
          eventId,
          eventType: 'platform.rollback.test',
          schemaVersion: 1,
          occurredAt: now,
          recordedAt: now,
          aggregateType: 'FeatureFlag',
          aggregateId: createUuidV7(),
          aggregateVersion: 1n,
          correlationId: createUuidV7(),
          causationId: null,
          tenantId: null,
          actorRef: 'system:test',
          producer: 'platform',
          payload: { rollback: true },
          payloadHash: 'rollback',
        });
        throw new Error('force rollback');
      }),
    ).rejects.toThrow('force rollback');

    expect(await outbox.findById(eventId)).toBeNull();

    const auditEventId = createUuidV7();
    await audit.append({
      auditEventId,
      eventType: 'platform.config.changed',
      actorId: 'system:test',
      actorRole: 'platform',
      action: 'feature_flag.read',
      targetType: 'feature_flag',
      targetId: 'COMMERCE_LIVE_ENABLED',
      tenantId: null,
      purposeCode: 'ops',
      reasonCode: 'test',
      occurredAt: now,
      beforeRef: null,
      afterRef: null,
      disclosedFieldNames: [],
      sourceIpHash: null,
      deviceRef: null,
      requestId: createUuidV7(),
      correlationId: createUuidV7(),
      traceId: null,
      outcome: 'SUCCESS',
      previousHash: null,
      eventHash: 'hash',
    });

    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await expect(
        client.query(`UPDATE audit.audit_event SET outcome = 'CHANGED' WHERE audit_event_id = $1`, [
          auditEventId,
        ]),
      ).rejects.toThrow(/permission denied|append-only/i);
    } finally {
      await client.end();
    }
  });
});
