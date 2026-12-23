import { createUuidV7, isUuid } from '@sabkuch/domain-kernel';

export function resolveRequestId(headerValue: string | undefined): string {
  if (headerValue && isUuid(headerValue)) {
    return headerValue;
  }
  return createUuidV7();
}

export function resolveCorrelationId(headerValue: string | undefined, requestId: string): string {
  if (headerValue && isUuid(headerValue)) {
    return headerValue;
  }
  return requestId;
}
