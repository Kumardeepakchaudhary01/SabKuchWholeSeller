import { redactRecord } from './redact';

describe('redactRecord', () => {
  it('redacts OTP, tokens, PAN, bank and address fields', () => {
    const redacted = redactRecord({
      requestId: '01900000-0000-7000-8000-000000000001',
      otp: '123456',
      accessToken: 'secret-token',
      pan: 'ABCDE1234F',
      bankAccount: '1234567890',
      address: '12 Full Street, City',
      nested: { refreshToken: 'refresh-secret', operation: 'health.live' },
    });

    expect(redacted.requestId).toBe('01900000-0000-7000-8000-000000000001');
    expect(redacted.otp).toBe('[REDACTED]');
    expect(redacted.accessToken).toBe('[REDACTED]');
    expect(redacted.pan).toBe('[REDACTED]');
    expect(redacted.bankAccount).toBe('[REDACTED]');
    expect(redacted.address).toBe('[REDACTED]');
    expect(redacted.nested).toEqual({
      refreshToken: '[REDACTED]',
      operation: 'health.live',
    });
  });
});
