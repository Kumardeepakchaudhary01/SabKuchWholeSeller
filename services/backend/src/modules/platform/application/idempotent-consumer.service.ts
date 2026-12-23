import type { DomainEvent } from '@sabkuch/domain-kernel';

import type { UnitOfWork } from '../../../infrastructure/database/unit-of-work';
import type { ConsumerInboxRepository } from '../domain/platform.ports';

export class IdempotentConsumer {
  constructor(
    private readonly inbox: ConsumerInboxRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async consume(
    consumerName: string,
    event: DomainEvent,
    handler: (event: DomainEvent) => Promise<void>,
  ): Promise<'processed' | 'duplicate'> {
    return this.unitOfWork.runInTransaction(async () => {
      const inserted = await this.inbox.tryRecord(consumerName, event.eventId, event.payloadHash);
      if (!inserted) {
        return 'duplicate';
      }
      await handler(event);
      return 'processed';
    });
  }
}
