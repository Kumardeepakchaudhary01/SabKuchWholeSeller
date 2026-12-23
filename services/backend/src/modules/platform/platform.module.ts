import { Module } from '@nestjs/common';

import { AppConfigService } from '../../config/app-config.service';
import { DatabaseModule } from '../../infrastructure/database/database.module';
import { TypeOrmAuditEventRepository } from '../../infrastructure/database/repositories/typeorm-audit-event.repository';
import { TypeOrmConsumerInboxRepository } from '../../infrastructure/database/repositories/typeorm-consumer-inbox.repository';
import { TypeOrmFeatureFlagRepository } from '../../infrastructure/database/repositories/typeorm-feature-flag.repository';
import { TypeOrmIdempotencyRepository } from '../../infrastructure/database/repositories/typeorm-idempotency.repository';
import { TypeOrmOutboxRepository } from '../../infrastructure/database/repositories/typeorm-outbox.repository';
import { TypeOrmUnitOfWork } from '../../infrastructure/database/typeorm-unit-of-work';
import { LocalEventPublisher } from '../../infrastructure/messaging/local-event-publisher';
import { AuditWriter } from './application/audit-writer.service';
import { FeatureFlagService } from './application/feature-flag.service';
import { IdempotencyService } from './application/idempotency.service';
import { IdempotentConsumer } from './application/idempotent-consumer.service';
import { OutboxDispatcher } from './application/outbox-dispatcher.service';
import { OutboxRecorder } from './application/outbox-recorder.service';
import { EVENT_PUBLISHER } from './domain/event-publisher.port';

export const FEATURE_FLAG_REPOSITORY = Symbol('FEATURE_FLAG_REPOSITORY');
export const OUTBOX_REPOSITORY = Symbol('OUTBOX_REPOSITORY');
export const IDEMPOTENCY_REPOSITORY = Symbol('IDEMPOTENCY_REPOSITORY');
export const AUDIT_EVENT_REPOSITORY = Symbol('AUDIT_EVENT_REPOSITORY');
export const CONSUMER_INBOX_REPOSITORY = Symbol('CONSUMER_INBOX_REPOSITORY');

@Module({
  imports: [DatabaseModule],
  providers: [
    TypeOrmFeatureFlagRepository,
    TypeOrmOutboxRepository,
    TypeOrmIdempotencyRepository,
    TypeOrmAuditEventRepository,
    TypeOrmConsumerInboxRepository,
    LocalEventPublisher,
    {
      provide: FEATURE_FLAG_REPOSITORY,
      useExisting: TypeOrmFeatureFlagRepository,
    },
    {
      provide: OUTBOX_REPOSITORY,
      useExisting: TypeOrmOutboxRepository,
    },
    {
      provide: IDEMPOTENCY_REPOSITORY,
      useExisting: TypeOrmIdempotencyRepository,
    },
    {
      provide: AUDIT_EVENT_REPOSITORY,
      useExisting: TypeOrmAuditEventRepository,
    },
    {
      provide: CONSUMER_INBOX_REPOSITORY,
      useExisting: TypeOrmConsumerInboxRepository,
    },
    {
      provide: EVENT_PUBLISHER,
      useExisting: LocalEventPublisher,
    },
    {
      provide: FeatureFlagService,
      inject: [FEATURE_FLAG_REPOSITORY],
      useFactory: (flags: TypeOrmFeatureFlagRepository) => new FeatureFlagService(flags),
    },
    {
      provide: IdempotencyService,
      inject: [IDEMPOTENCY_REPOSITORY, AppConfigService],
      useFactory: (records: TypeOrmIdempotencyRepository, config: AppConfigService) =>
        new IdempotencyService(records, config.idempotencyRetentionDays * 86_400_000),
    },
    {
      provide: AuditWriter,
      inject: [AUDIT_EVENT_REPOSITORY, TypeOrmUnitOfWork],
      useFactory: (audit: TypeOrmAuditEventRepository, unitOfWork: TypeOrmUnitOfWork) =>
        new AuditWriter(audit, unitOfWork),
    },
    {
      provide: OutboxRecorder,
      inject: [OUTBOX_REPOSITORY, TypeOrmUnitOfWork],
      useFactory: (outbox: TypeOrmOutboxRepository, unitOfWork: TypeOrmUnitOfWork) =>
        new OutboxRecorder(outbox, unitOfWork),
    },
    {
      provide: OutboxDispatcher,
      inject: [OUTBOX_REPOSITORY, EVENT_PUBLISHER],
      useFactory: (outbox: TypeOrmOutboxRepository, publisher: LocalEventPublisher) =>
        new OutboxDispatcher(outbox, publisher, 'local-dispatcher'),
    },
    {
      provide: IdempotentConsumer,
      inject: [CONSUMER_INBOX_REPOSITORY, TypeOrmUnitOfWork],
      useFactory: (inbox: TypeOrmConsumerInboxRepository, unitOfWork: TypeOrmUnitOfWork) =>
        new IdempotentConsumer(inbox, unitOfWork),
    },
  ],
  exports: [
    FeatureFlagService,
    IdempotencyService,
    AuditWriter,
    OutboxRecorder,
    OutboxDispatcher,
    IdempotentConsumer,
    LocalEventPublisher,
    FEATURE_FLAG_REPOSITORY,
    OUTBOX_REPOSITORY,
    IDEMPOTENCY_REPOSITORY,
    AUDIT_EVENT_REPOSITORY,
    CONSUMER_INBOX_REPOSITORY,
    EVENT_PUBLISHER,
  ],
})
export class PlatformModule {}
