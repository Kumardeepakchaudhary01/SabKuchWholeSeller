import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DomainError } from '@sabkuch/domain-kernel';

import { ApiException } from '../http/api-exception';
import { mapException } from './problem-details.filter';

describe('mapException', () => {
  it('maps validation failures to API.VALIDATION_ERROR without leaking internals', () => {
    const mapped = mapException(
      new BadRequestException({
        fieldErrors: [{ field: 'role', code: 'VALIDATION.ISENUM' }],
      }),
    );
    expect(mapped.status).toBe(400);
    expect(mapped.code).toBe('API.VALIDATION_ERROR');
    expect(mapped.fieldErrors).toEqual([{ field: 'role', code: 'VALIDATION.ISENUM' }]);
  });

  it('maps unknown exceptions to a safe SYSTEM.INTERNAL body', () => {
    const mapped = mapException(new Error('SELECT * FROM secrets WHERE token=abc'));
    expect(mapped.status).toBe(500);
    expect(mapped.code).toBe('SYSTEM.INTERNAL');
    expect(mapped.detail).toBe('The request could not be completed.');
    expect(mapped.detail).not.toMatch(/SELECT|token/i);
  });

  it('maps DomainError and ApiException using stable codes', () => {
    expect(
      mapException(
        new DomainError('API.IDEMPOTENCY_KEY_REUSED', 'Idempotency-Key was reused.', {
          errorClass: 'CONFLICT',
        }),
      ).status,
    ).toBe(409);
    expect(
      mapException(
        new ApiException({
          status: 409,
          code: 'API.IDEMPOTENCY_KEY_REUSED',
          title: 'Conflict',
          detail: 'Idempotency-Key was reused with a different request.',
          errorClass: 'CONFLICT',
          retryable: false,
        }),
      ).code,
    ).toBe('API.IDEMPOTENCY_KEY_REUSED');
    expect(mapException(new NotFoundException()).code).toBe('RESOURCE.NOT_FOUND');
  });
});
