import { AsyncLocalStorage } from 'node:async_hooks';

import { Injectable } from '@nestjs/common';
import { DataSource, type QueryRunner } from 'typeorm';

import type { UnitOfWork } from './unit-of-work';

const queryRunnerStore = new AsyncLocalStorage<QueryRunner>();

@Injectable()
export class TypeOrmUnitOfWork implements UnitOfWork {
  constructor(private readonly dataSource: DataSource) {}

  getQueryRunner(): QueryRunner | undefined {
    return queryRunnerStore.getStore();
  }

  async setTenantContext(input: {
    userId: string;
    actorRef: string;
    buyerId?: string | null;
    sellerId?: string | null;
    adminReview?: boolean;
  }): Promise<void> {
    const runner = queryRunnerStore.getStore();
    if (!runner) {
      throw new Error('Tenant context requires an active database transaction.');
    }
    assertUuid(input.userId, 'userId');
    if (input.buyerId) {
      assertUuid(input.buyerId, 'buyerId');
    }
    if (input.sellerId) {
      assertUuid(input.sellerId, 'sellerId');
    }
    await runner.query(`SELECT set_config('app.user_id', $1, true)`, [input.userId]);
    await runner.query(`SELECT set_config('app.actor_ref', $1, true)`, [input.actorRef]);
    await runner.query(`SELECT set_config('app.buyer_id', $1, true)`, [input.buyerId ?? '']);
    await runner.query(`SELECT set_config('app.seller_id', $1, true)`, [input.sellerId ?? '']);
    await runner.query(`SELECT set_config('app.admin_review', $1, true)`, [
      input.adminReview ? 'true' : '',
    ]);
  }

  isInTransaction(): boolean {
    return queryRunnerStore.getStore() !== undefined;
  }

  async runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    const existing = queryRunnerStore.getStore();
    if (existing) {
      return work();
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const result = await queryRunnerStore.run(queryRunner, work);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertUuid(value: string, field: string): void {
  if (!UUID_PATTERN.test(value)) {
    throw new Error(`Invalid tenant context ${field}.`);
  }
}
