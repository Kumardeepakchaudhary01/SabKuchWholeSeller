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
