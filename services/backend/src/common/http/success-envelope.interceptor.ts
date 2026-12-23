import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { map, type Observable } from 'rxjs';

import { REQUEST_CONTEXT_KEY, type RequestContext } from '../request-context/request-context';
import type { SuccessEnvelope } from './problem-details';

@Injectable()
export class SuccessEnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { [REQUEST_CONTEXT_KEY]?: RequestContext }>();
    if (isProbePath(request.path) || isProblemResponse(context)) {
      return next.handle();
    }

    return next.handle().pipe(
      map((body: unknown) => {
        if (isSuccessEnvelope(body) || isProblemBody(body)) {
          return body;
        }
        const envelope: SuccessEnvelope<unknown> = {
          data: body ?? null,
          meta: {
            requestId: request[REQUEST_CONTEXT_KEY]?.requestId ?? 'unknown',
            serverTime: new Date().toISOString(),
          },
        };
        return envelope;
      }),
    );
  }
}

function isProbePath(path: string): boolean {
  return path === '/health/live' || path === '/health/ready' || path === '/health/dependencies';
}

function isSuccessEnvelope(body: unknown): body is SuccessEnvelope<unknown> {
  return (
    typeof body === 'object' &&
    body !== null &&
    'data' in body &&
    'meta' in body &&
    typeof (body as SuccessEnvelope<unknown>).meta === 'object'
  );
}

function isProblemBody(body: unknown): boolean {
  return typeof body === 'object' && body !== null && 'code' in body && 'errorClass' in body;
}

function isProblemResponse(context: ExecutionContext): boolean {
  const status = context.switchToHttp().getResponse<{ statusCode?: number }>().statusCode;
  return typeof status === 'number' && status >= 400;
}
