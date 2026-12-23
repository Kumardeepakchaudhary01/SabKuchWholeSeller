import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { REQUEST_CONTEXT_KEY, type RequestContext } from './request-context';
import { resolveCorrelationId, resolveRequestId } from './request-id';
import { resolveTraceId } from './trace-id';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const requestId = resolveRequestId(headerAsString(req.headers['x-request-id']));
    const correlationId = resolveCorrelationId(
      headerAsString(req.headers['x-correlation-id']),
      requestId,
    );
    const traceId = resolveTraceId(
      headerAsString(req.headers.traceparent),
      requestId.replaceAll('-', ''),
    );

    const context: RequestContext = {
      requestId,
      correlationId,
      traceId,
    };

    (req as Request & { [REQUEST_CONTEXT_KEY]: RequestContext })[REQUEST_CONTEXT_KEY] = context;
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Correlation-Id', correlationId);
    next();
  }
}

function headerAsString(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}
