import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type {
  IdempotencyRecord,
  IdempotencyRepository,
} from '../../../modules/platform/domain/platform.ports';
import { IdempotencyRecordEntity } from '../entities/idempotency-record.entity';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

@Injectable()
export class TypeOrmIdempotencyRepository implements IdempotencyRepository {
  constructor(
    private readonly dataSource: DataSource,
    private readonly unitOfWork: TypeOrmUnitOfWork,
  ) {}

  async insert(record: IdempotencyRecord): Promise<void> {
    const inserted = await this.tryInsert(record);
    if (!inserted) {
      throw new Error('Idempotency record already exists for this scope.');
    }
  }

  async tryInsert(record: IdempotencyRecord): Promise<boolean> {
    const manager = this.manager();
    const now = new Date();
    const result = returningRows(
      await manager.query(
        `
        INSERT INTO platform.idempotency_record (
          idempotency_id, principal, operation, scope, idempotency_key, request_hash,
          processing_state, response_status, resource_ref, correlation_id, response_body,
          expires_at, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13)
        ON CONFLICT (principal, operation, scope, idempotency_key) DO NOTHING
        RETURNING idempotency_id
      `,
        [
          record.idempotencyId,
          record.principal,
          record.operation,
          record.scope,
          record.idempotencyKey,
          record.requestHash,
          record.processingState,
          record.responseStatus,
          record.resourceRef,
          record.correlationId,
          record.responseBody,
          record.expiresAt,
          now,
        ],
      ),
    );
    return result.length > 0;
  }

  async findByScope(
    principal: string,
    operation: string,
    scope: string,
    idempotencyKey: string,
  ): Promise<IdempotencyRecord | null> {
    const row = await this.manager().findOne(IdempotencyRecordEntity, {
      where: { principal, operation, scope, idempotencyKey },
    });
    if (!row) {
      return null;
    }
    return {
      idempotencyId: row.idempotencyId,
      principal: row.principal,
      operation: row.operation,
      scope: row.scope,
      idempotencyKey: row.idempotencyKey,
      requestHash: row.requestHash,
      processingState: row.processingState as IdempotencyRecord['processingState'],
      responseStatus: row.responseStatus,
      resourceRef: row.resourceRef,
      correlationId: row.correlationId,
      responseBody: row.responseBody,
      expiresAt: row.expiresAt,
    };
  }

  async complete(input: {
    principal: string;
    operation: string;
    scope: string;
    idempotencyKey: string;
    processingState: Exclude<IdempotencyRecord['processingState'], 'IN_PROGRESS'>;
    responseStatus: number;
    resourceRef: string | null;
    responseBody: Record<string, unknown> | null;
  }): Promise<void> {
    await this.manager().update(
      IdempotencyRecordEntity,
      {
        principal: input.principal,
        operation: input.operation,
        scope: input.scope,
        idempotencyKey: input.idempotencyKey,
      },
      {
        processingState: input.processingState,
        responseStatus: input.responseStatus,
        resourceRef: input.resourceRef,
        responseBody: input.responseBody as never,
        updatedAt: new Date(),
      },
    );
  }

  private manager() {
    return this.unitOfWork.getQueryRunner()?.manager ?? this.dataSource.manager;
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
