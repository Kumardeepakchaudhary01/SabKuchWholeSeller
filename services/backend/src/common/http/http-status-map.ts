import type { DomainErrorClass } from '@sabkuch/domain-kernel';

export function httpStatusForDomainError(errorClass: DomainErrorClass, code: string): number {
  if (
    code === 'API.IDEMPOTENCY_KEY_REUSED' ||
    code === 'IDEMPOTENCY.KEY_REUSED_WITH_DIFFERENT_REQUEST'
  ) {
    return 409;
  }
  switch (errorClass) {
    case 'VALIDATION':
      return 400;
    case 'AUTHORIZATION':
      return 403;
    case 'NOT_FOUND':
      return 404;
    case 'CONFLICT':
      return 409;
    case 'BUSINESS_RULE':
      return 422;
    case 'SYSTEM':
      return 500;
    default:
      return 500;
  }
}

export function titleForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'Invalid request';
    case 401:
      return 'Unauthenticated';
    case 403:
      return 'Forbidden';
    case 404:
      return 'Resource not found';
    case 409:
      return 'Conflict';
    case 422:
      return 'Business rule rejected';
    case 426:
      return 'Upgrade required';
    case 429:
      return 'Rate limited';
    case 503:
      return 'Service unavailable';
    default:
      return status >= 500 ? 'Internal error' : 'Request failed';
  }
}
