import { backoffMs } from './outbox-dispatcher.service';

describe('backoffMs', () => {
  it('returns a bounded jittered delay', () => {
    const delay = backoffMs(3);
    expect(delay).toBeGreaterThanOrEqual(0);
    expect(delay).toBeLessThanOrEqual(60_000);
  });
});
