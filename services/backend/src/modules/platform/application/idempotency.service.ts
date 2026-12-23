import { createUuidV7, parseIdempotencyKey } from '@sabkuch/domain-kernel';

import { ApiException } from '../../../common/http/api-exception';
import type { IdempotencyRecord, IdempotencyRepository } from '../domain/platform.ports';

export interface IdempotencyBeginResult {
  kind: 'acquired' | 'replay' | 'in_progress';
  record: IdempotencyRecord;
}

export class IdempotencyService {
  constructor(
    private readonly records: IdempotencyRepository,
    private readonly retentionMs: number,
  ) {}

  parseKey(raw: string | undefined): string {
    if (!raw) {
      throw new ApiException({
        status: 400,
        code: 'API.VALIDATION_ERROR',
        title: 'Invalid request',
        detail: 'Idempotency-Key is required for this command.',
        errorClass: 'VALIDATION',
        retryable: false,
        fieldErrors: [{ field: 'Idempotency-Key', code: 'VALIDATION.REQUIRED' }],
      });
    }
    try {
      return parseIdempotencyKey(raw);
    } catch {
      throw new ApiException({
        status: 400,
        code: 'IDEMPOTENCY.KEY_INVALID',
        title: 'Invalid request',
        detail:
          'Idempotency-Key must be a canonical UUIDv4 or UUIDv7 string of at most 64 characters.',
        errorClass: 'VALIDATION',
        retryable: false,
        fieldErrors: [{ field: 'Idempotency-Key', code: 'VALIDATION.FORMAT' }],
      });
    }
  }

  async begin(input: {
    principal: string;
    operation: string;
    scope: string;
    idempotencyKey: string;
    requestHash: string;
    correlationId: string;
  }): Promise<IdempotencyBeginResult> {
    const now = new Date();
    const record: IdempotencyRecord = {
      idempotencyId: createUuidV7(),
      principal: input.principal,
      operation: input.operation,
      scope: input.scope,
      idempotencyKey: input.idempotencyKey,
      requestHash: input.requestHash,
      processingState: 'IN_PROGRESS',
      responseStatus: null,
      resourceRef: null,
      correlationId: input.correlationId,
      responseBody: null,
      expiresAt: new Date(now.getTime() + this.retentionMs),
    };

    const inserted = await this.records.tryInsert(record);
    if (inserted) {
      return { kind: 'acquired', record };
    }

    const existing = await this.records.findByScope(
      input.principal,
      input.operation,
      input.scope,
      input.idempotencyKey,
    );
    if (!existing) {
      throw new ApiException({
        status: 409,
        code: 'API.IDEMPOTENCY_IN_PROGRESS',
        title: 'Conflict',
        detail: 'The original request is still being processed.',
        errorClass: 'CONFLICT',
        retryable: true,
      });
    }
    if (existing.requestHash !== input.requestHash) {
      throw new ApiException({
        status: 409,
        code: 'API.IDEMPOTENCY_KEY_REUSED',
        title: 'Conflict',
        detail: 'Idempotency-Key was reused with a different request.',
        errorClass: 'CONFLICT',
        retryable: false,
      });
    }
    if (existing.processingState === 'IN_PROGRESS') {
      return { kind: 'in_progress', record: existing };
    }
    return { kind: 'replay', record: existing };
  }

  async waitForCompletion(
    input: {
      principal: string;
      operation: string;
      scope: string;
      idempotencyKey: string;
    },
    timeoutMs = 2_000,
  ): Promise<IdempotencyRecord> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const current = await this.records.findByScope(
        input.principal,
        input.operation,
        input.scope,
        input.idempotencyKey,
      );
      if (current && current.processingState !== 'IN_PROGRESS') {
        return current;
      }
      await delay(50);
    }
    throw new ApiException({
      status: 202,
      code: 'API.IDEMPOTENCY_IN_PROGRESS',
      title: 'Accepted',
      detail: 'The original request is still being processed.',
      errorClass: 'CONFLICT',
      retryable: true,
    });
  }

  async succeed(input: {
    principal: string;
    operation: string;
    scope: string;
    idempotencyKey: string;
    responseStatus: number;
    resourceRef: string | null;
    responseBody: Record<string, unknown> | null;
  }): Promise<void> {
    await this.records.complete({
      ...input,
      processingState: 'SUCCEEDED',
    });
  }

  async failFinal(input: {
    principal: string;
    operation: string;
    scope: string;
    idempotencyKey: string;
    responseStatus: number;
    responseBody: Record<string, unknown> | null;
  }): Promise<void> {
    await this.records.complete({
      ...input,
      processingState: 'FAILED_FINAL',
      resourceRef: null,
    });
  }

  async markUnknown(input: {
    principal: string;
    operation: string;
    scope: string;
    idempotencyKey: string;
    responseStatus: number;
    responseBody: Record<string, unknown> | null;
  }): Promise<void> {
    await this.records.complete({
      ...input,
      processingState: 'UNKNOWN',
      resourceRef: null,
    });
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
