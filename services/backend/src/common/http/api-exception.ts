import { HttpException } from '@nestjs/common';

import type { FieldError } from './problem-details';

export class ApiException extends HttpException {
  readonly code: string;
  readonly errorClass: string;
  readonly retryable: boolean;
  readonly fieldErrors: FieldError[];
  readonly safeDetail: string;
  readonly retryAfterSeconds?: number;

  constructor(input: {
    status: number;
    code: string;
    title: string;
    detail: string;
    errorClass: string;
    retryable: boolean;
    fieldErrors?: FieldError[];
    retryAfterSeconds?: number;
  }) {
    super(
      {
        statusCode: input.status,
        message: input.detail,
      },
      input.status,
    );
    this.code = input.code;
    this.errorClass = input.errorClass;
    this.retryable = input.retryable;
    this.fieldErrors = input.fieldErrors ?? [];
    this.safeDetail = input.detail;
    if (input.retryAfterSeconds !== undefined) {
      this.retryAfterSeconds = input.retryAfterSeconds;
    }
  }
}
