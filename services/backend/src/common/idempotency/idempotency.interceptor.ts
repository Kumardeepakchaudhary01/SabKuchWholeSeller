import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { catchError, from, mergeMap, of, throwError, type Observable } from 'rxjs';

import { ApiException } from '../http/api-exception';
import { REQUEST_CONTEXT_KEY, type RequestContext } from '../request-context/request-context';
import { PRINCIPAL_KEY, type RequestPrincipal } from '../../modules/identity/domain/identity.types';
import { IdempotencyService } from '../../modules/platform/application/idempotency.service';
import { fingerprintRequest } from '../../modules/platform/application/request-fingerprint';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(@Inject(IdempotencyService) private readonly idempotency: IdempotencyService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<
      Request & { [REQUEST_CONTEXT_KEY]?: RequestContext; [PRINCIPAL_KEY]?: RequestPrincipal }
    >();
    const response = http.getResponse<Response>();

    if (!MUTATING_METHODS.has(request.method.toUpperCase()) || isExempt(request.path)) {
      return next.handle();
    }

    return from(this.begin(request)).pipe(
      mergeMap((decision) => {
        if (decision.kind === 'replay') {
          response.status(decision.record.responseStatus ?? 200);
          return of(decision.record.responseBody);
        }
        return next.handle().pipe(
          mergeMap((body) =>
            from(
              this.idempotency.succeed({
                principal: decision.principal,
                operation: decision.operation,
                scope: decision.scope,
                idempotencyKey: decision.key,
                responseStatus: response.statusCode || 200,
                resourceRef: extractResourceRef(body),
                responseBody: asRecord(body),
              }),
            ).pipe(mergeMap(() => of(body))),
          ),
          catchError((error: unknown) =>
            from(this.fail(decision, error)).pipe(mergeMap(() => throwError(() => error))),
          ),
        );
      }),
    );
  }

  private async begin(
    request: Request & {
      [REQUEST_CONTEXT_KEY]?: RequestContext;
      [PRINCIPAL_KEY]?: RequestPrincipal;
    },
  ): Promise<{
    kind: 'acquired' | 'replay';
    principal: string;
    operation: string;
    scope: string;
    key: string;
    record: Awaited<ReturnType<IdempotencyService['begin']>>['record'];
  }> {
    const key = this.idempotency.parseKey(headerAsString(request.headers['idempotency-key']));
    const principal = request[PRINCIPAL_KEY]?.userId ?? 'unauthenticated';
    const operation = `${request.method.toUpperCase()} ${request.route?.path ?? request.path}`;
    const scope = request.path;
    const requestHash = fingerprintRequest({
      method: request.method,
      path: request.path,
      query: request.query as Record<string, unknown>,
      body: request.body,
    });
    const started = await this.idempotency.begin({
      principal,
      operation,
      scope,
      idempotencyKey: key,
      requestHash,
      correlationId: request[REQUEST_CONTEXT_KEY]?.correlationId ?? 'unknown',
    });

    if (started.kind === 'in_progress') {
      const completed = await this.idempotency.waitForCompletion({
        principal,
        operation,
        scope,
        idempotencyKey: key,
      });
      return { kind: 'replay', principal, operation, scope, key, record: completed };
    }

    return {
      kind: started.kind,
      principal,
      operation,
      scope,
      key,
      record: started.record,
    };
  }

  private async fail(
    decision: { principal: string; operation: string; scope: string; key: string },
    error: unknown,
  ): Promise<void> {
    const retryable = error instanceof ApiException ? error.retryable : false;
    const status = error instanceof ApiException ? error.getStatus() : 500;
    if (retryable || status >= 500) {
      await this.idempotency.markUnknown({
        principal: decision.principal,
        operation: decision.operation,
        scope: decision.scope,
        idempotencyKey: decision.key,
        responseStatus: status,
        responseBody: null,
      });
      return;
    }
    await this.idempotency.failFinal({
      principal: decision.principal,
      operation: decision.operation,
      scope: decision.scope,
      idempotencyKey: decision.key,
      responseStatus: status,
      responseBody: null,
    });
  }
}

function isExempt(path: string): boolean {
  return path.startsWith('/health') || path.includes('/webhooks/');
}

function headerAsString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function asRecord(body: unknown): Record<string, unknown> | null {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  return { value: body ?? null };
}

function extractResourceRef(body: unknown): string | null {
  if (body && typeof body === 'object' && 'id' in body && typeof body.id === 'string') {
    return body.id;
  }
  return null;
}
