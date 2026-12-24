import { ApiException } from '../../../common/http/api-exception';

export function documentError(code: string, status: number, detail: string): ApiException {
  return new ApiException({
    status,
    code,
    title: status === 404 ? 'Not found' : status === 409 ? 'Conflict' : 'Request rejected',
    detail,
    errorClass: status === 404 ? 'NOT_FOUND' : status === 409 ? 'CONFLICT' : 'VALIDATION',
    retryable: false,
  });
}
