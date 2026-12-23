import { resolveTraceId } from './trace-id';

describe('resolveTraceId', () => {
  it('extracts a W3C trace id and ignores untrusted values', () => {
    expect(
      resolveTraceId('00-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-bbbbbbbbbbbbbbbb-01', 'fallback'),
    ).toBe('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
    expect(resolveTraceId('not-a-trace', 'fallback')).toBe('fallback');
    expect(
      resolveTraceId('00-00000000000000000000000000000000-bbbbbbbbbbbbbbbb-01', 'fallback'),
    ).toBe('fallback');
  });
});
