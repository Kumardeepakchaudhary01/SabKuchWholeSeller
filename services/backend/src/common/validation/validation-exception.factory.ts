import { BadRequestException, type ValidationError } from '@nestjs/common';

import type { FieldError } from '../http/problem-details';

export function validationExceptionFactory(errors: ValidationError[]): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    message: 'The request could not be validated.',
    fieldErrors: flattenValidationErrors(errors),
  });
}

export function flattenValidationErrors(errors: ValidationError[], parentPath = ''): FieldError[] {
  const fieldErrors: FieldError[] = [];
  for (const error of errors) {
    const field = parentPath ? `${parentPath}.${error.property}` : error.property;
    if (error.constraints) {
      for (const code of Object.keys(error.constraints)) {
        fieldErrors.push({ field, code: `VALIDATION.${code.toUpperCase()}` });
      }
    }
    if (error.children && error.children.length > 0) {
      fieldErrors.push(...flattenValidationErrors(error.children, field));
    }
  }
  return fieldErrors;
}
