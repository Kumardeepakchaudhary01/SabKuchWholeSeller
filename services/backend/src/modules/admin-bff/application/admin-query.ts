import { ApiException } from '../../../common/http/api-exception';

export const ADMIN_PAGE_SIZE_DEFAULT = 50;
export const ADMIN_PAGE_SIZE_MAX = 200;

export interface AdminListQuery {
  pageSize: number;
  cursor: string | null;
  sort: string | null;
}

export function parseAdminListQuery(
  input: {
    pageSize?: string | number;
    cursor?: string;
    sort?: string;
  },
  allowedSortFields: readonly string[],
): AdminListQuery {
  const pageSize = parsePageSize(input.pageSize);
  const cursor = parseCursor(input.cursor);
  const sort = parseSort(input.sort, allowedSortFields);
  return { pageSize, cursor, sort };
}

function parsePageSize(value: string | number | undefined): number {
  if (value === undefined || value === '') {
    return ADMIN_PAGE_SIZE_DEFAULT;
  }
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > ADMIN_PAGE_SIZE_MAX) {
    throw validationError('pageSize', 'VALIDATION.RANGE');
  }
  return parsed;
}

function parseCursor(value: string | undefined): string | null {
  if (value === undefined || value === '') {
    return null;
  }
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(value)) {
    throw validationError('cursor', 'VALIDATION.FORMAT');
  }
  return value;
}

function parseSort(value: string | undefined, allowedSortFields: readonly string[]): string | null {
  if (value === undefined || value === '') {
    return null;
  }
  if (!allowedSortFields.includes(value)) {
    throw validationError('sort', 'VALIDATION.ALLOWLIST');
  }
  return value;
}

function validationError(field: string, code: string): ApiException {
  return new ApiException({
    status: 400,
    code: 'API.VALIDATION_ERROR',
    title: 'Invalid request',
    detail: 'The request could not be validated.',
    errorClass: 'REQUEST',
    retryable: false,
    fieldErrors: [{ field, code }],
  });
}
