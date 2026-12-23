import {
  Catch,
  type ArgumentsHost,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { DomainError } from '@sabkuch/domain-kernel';
import type { Logger } from 'pino';
import type { Request, Response } from 'express';

import { APP_LOGGER } from '../../infrastructure/observability/logger.module';
import { ApiException } from '../http/api-exception';
import { httpStatusForDomainError, titleForStatus } from '../http/http-status-map';
import { PROBLEM_TYPE_BASE, type FieldError, type ProblemDetails } from '../http/problem-details';
import { REQUEST_CONTEXT_KEY, type RequestContext } from '../request-context/request-context';

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  constructor(@Inject(APP_LOGGER) private readonly logger: Logger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request & { [REQUEST_CONTEXT_KEY]?: RequestContext }>();
    const context = request[REQUEST_CONTEXT_KEY];
    const mapped = mapException(exception);

    const problem: ProblemDetails = {
      type: `${PROBLEM_TYPE_BASE}/${mapped.code.toLowerCase().replaceAll('.', '-')}`,
      title: mapped.title,
      status: mapped.status,
      detail: mapped.detail,
      instance: request.originalUrl ?? request.url,
      code: mapped.code,
      errorClass: mapped.errorClass,
      retryable: mapped.retryable,
      fieldErrors: mapped.fieldErrors,
      requestId: context?.requestId ?? 'unknown',
      correlationId: context?.correlationId ?? 'unknown',
      traceId: context?.traceId ?? 'unknown',
    };

    this.logger.error(
      {
        requestId: problem.requestId,
        correlationId: problem.correlationId,
        traceId: problem.traceId,
        errorCode: problem.code,
        status: problem.status,
        err:
          exception instanceof Error
            ? { name: exception.name, message: exception.message }
            : undefined,
      },
      'request failed',
    );

    if (mapped.retryAfterSeconds !== undefined) {
      response.setHeader('Retry-After', String(mapped.retryAfterSeconds));
    }
    response.setHeader('Content-Type', 'application/problem+json');
    response.status(mapped.status).json(problem);
  }
}

interface MappedProblem {
  status: number;
  code: string;
  title: string;
  detail: string;
  errorClass: string;
  retryable: boolean;
  fieldErrors: FieldError[];
  retryAfterSeconds?: number;
}

export function mapException(exception: unknown): MappedProblem {
  if (exception instanceof ApiException) {
    const mapped: MappedProblem = {
      status: exception.getStatus(),
      code: exception.code,
      title: titleForStatus(exception.getStatus()),
      detail: exception.safeDetail,
      errorClass: exception.errorClass,
      retryable: exception.retryable,
      fieldErrors: exception.fieldErrors,
    };
    if (exception.retryAfterSeconds !== undefined) {
      mapped.retryAfterSeconds = exception.retryAfterSeconds;
    }
    return mapped;
  }

  if (exception instanceof DomainError) {
    const status = httpStatusForDomainError(exception.errorClass, exception.code);
    return {
      status,
      code: exception.code,
      title: titleForStatus(status),
      detail: safeDomainDetail(exception),
      errorClass: exception.errorClass,
      retryable: exception.retryable,
      fieldErrors: [],
    };
  }

  if (exception instanceof HttpException) {
    return mapHttpException(exception);
  }

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: 'SYSTEM.INTERNAL',
    title: 'Internal error',
    detail: 'The request could not be completed.',
    errorClass: 'SYSTEM',
    retryable: false,
    fieldErrors: [],
  };
}

function mapHttpException(exception: HttpException): MappedProblem {
  const status = exception.getStatus();
  const payload = exception.getResponse();
  const fieldErrors = extractFieldErrors(payload);

  if (status === HttpStatus.BAD_REQUEST) {
    return {
      status,
      code: 'API.VALIDATION_ERROR',
      title: titleForStatus(status),
      detail: 'The request could not be validated.',
      errorClass: 'VALIDATION',
      retryable: false,
      fieldErrors,
    };
  }

  if (status === HttpStatus.NOT_FOUND) {
    return {
      status,
      code: 'RESOURCE.NOT_FOUND',
      title: titleForStatus(status),
      detail: 'The requested resource was not found.',
      errorClass: 'NOT_FOUND',
      retryable: false,
      fieldErrors: [],
    };
  }

  if (status === HttpStatus.SERVICE_UNAVAILABLE) {
    return {
      status,
      code: 'DEPENDENCY.TIMEOUT',
      title: titleForStatus(status),
      detail: 'A required dependency is unavailable.',
      errorClass: 'SYSTEM',
      retryable: true,
      fieldErrors: [],
    };
  }

  if (status === HttpStatus.TOO_MANY_REQUESTS) {
    return {
      status,
      code: 'RATE_LIMIT.EXCEEDED',
      title: titleForStatus(status),
      detail: 'The request was rate limited.',
      errorClass: 'REQUEST',
      retryable: true,
      fieldErrors: [],
      retryAfterSeconds: 1,
    };
  }

  if (status >= 500) {
    return {
      status,
      code: 'SYSTEM.INTERNAL',
      title: 'Internal error',
      detail: 'The request could not be completed.',
      errorClass: 'SYSTEM',
      retryable: false,
      fieldErrors: [],
    };
  }

  return {
    status,
    code:
      status === 401
        ? 'AUTH.TOKEN_INVALID'
        : status === 403
          ? 'ACCESS.RESOURCE_FORBIDDEN'
          : 'API.REQUEST_REJECTED',
    title: titleForStatus(status),
    detail: 'The request could not be completed.',
    errorClass: status === 401 || status === 403 ? 'AUTHORIZATION' : 'REQUEST',
    retryable: false,
    fieldErrors,
  };
}

function extractFieldErrors(payload: string | object): FieldError[] {
  if (typeof payload !== 'object' || payload === null || !('fieldErrors' in payload)) {
    return [];
  }
  const value = (payload as { fieldErrors?: unknown }).fieldErrors;
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isFieldError);
}

function isFieldError(value: unknown): value is FieldError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'field' in value &&
    'code' in value &&
    typeof (value as FieldError).field === 'string' &&
    typeof (value as FieldError).code === 'string'
  );
}

function safeDomainDetail(exception: DomainError): string {
  if (exception.errorClass === 'SYSTEM') {
    return 'The request could not be completed.';
  }
  return exception.message;
}
