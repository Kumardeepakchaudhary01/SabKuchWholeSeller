import { resolveCorrelationId, resolveRequestId } from './request-id';

describe('request identifiers', () => {
  it('keeps a valid inbound UUID request id', () => {
    const inbound = '01900000-0000-7000-8000-000000000099';
    expect(resolveRequestId(inbound)).toBe(inbound);
  });

  it('generates a UUID when the inbound request id is untrusted', () => {
    const generated = resolveRequestId('not-a-uuid');
    expect(generated).not.toBe('not-a-uuid');
    expect(generated).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('falls back to the request id when correlation id is missing', () => {
    const requestId = '01900000-0000-7000-8000-000000000099';
    expect(resolveCorrelationId(undefined, requestId)).toBe(requestId);
  });
});
