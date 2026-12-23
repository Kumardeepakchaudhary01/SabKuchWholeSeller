export type DomainErrorClass =
  | 'VALIDATION'
  | 'BUSINESS_RULE'
  | 'CONFLICT'
  | 'NOT_FOUND'
  | 'AUTHORIZATION'
  | 'SYSTEM';

export class DomainError extends Error {
  readonly code: string;
  readonly errorClass: DomainErrorClass;
  readonly retryable: boolean;

  constructor(
    code: string,
    message: string,
    options?: { errorClass?: DomainErrorClass; retryable?: boolean },
  ) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.errorClass = options?.errorClass ?? 'BUSINESS_RULE';
    this.retryable = options?.retryable ?? false;
  }
}
