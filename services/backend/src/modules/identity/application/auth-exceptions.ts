import { ApiException } from '../../../common/http/api-exception';

export function unauthenticated(): ApiException {
  return new ApiException({
    status: 401,
    code: 'AUTH.TOKEN_INVALID',
    title: 'Unauthenticated',
    detail: 'Authentication is required or invalid.',
    errorClass: 'AUTHENTICATION',
    retryable: false,
  });
}

export function sessionRevoked(): ApiException {
  return new ApiException({
    status: 401,
    code: 'AUTH.SESSION_REVOKED',
    title: 'Unauthenticated',
    detail: 'Authentication is required or invalid.',
    errorClass: 'AUTHENTICATION',
    retryable: false,
  });
}

export function forbidden(): ApiException {
  return new ApiException({
    status: 403,
    code: 'ACCESS.RESOURCE_FORBIDDEN',
    title: 'Forbidden',
    detail: 'The request is not permitted.',
    errorClass: 'AUTHORIZATION',
    retryable: false,
  });
}

export function roleNotGranted(): ApiException {
  return new ApiException({
    status: 403,
    code: 'AUTH.ROLE_NOT_GRANTED',
    title: 'Forbidden',
    detail: 'The request is not permitted.',
    errorClass: 'AUTHORIZATION',
    retryable: false,
  });
}
