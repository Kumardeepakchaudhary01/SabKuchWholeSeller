import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type { ConsumerInboxRepository } from '../../../modules/platform/domain/platform.ports';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

@Injectable()
export class TypeOrmConsumerInboxRepository implements ConsumerInboxRepository {
  constructor(
    private readonly dataSource: DataSource,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async tryRecord(consumerName: string, eventId: string, payloadHash: string): Promise<boolean> {
    const manager = this.unitOfWork.getQueryRunner()?.manager ?? this.dataSource.manager;
    const result = returningRows(
      await manager.query(
        `
        INSERT INTO platform.consumer_inbox (consumer_name, event_id, payload_hash, processed_at)
        VALUES ($1, $2, $3, now())
        ON CONFLICT (consumer_name, event_id) DO NOTHING
        RETURNING event_id
      `,
        [consumerName, eventId, payloadHash],
      ),
    );
    return result.length > 0;
  }
}

function returningRows(result: unknown): unknown[] {
  if (
    Array.isArray(result) &&
    result.length === 2 &&
    Array.isArray(result[0]) &&
    typeof result[1] === 'number'
  ) {
    return result[0];
  }
  return Array.isArray(result) ? result : [];
}
