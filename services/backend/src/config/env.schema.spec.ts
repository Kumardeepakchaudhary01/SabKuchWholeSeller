import { loadEnv } from './env.schema';

const validEnv = {
  APP_ENV: 'local',
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://sabkuch_api:local@localhost:5432/sabkuch',
  REDIS_URL: 'redis://localhost:6379',
};

describe('loadEnv', () => {
  it('loads a valid local configuration with live flags disabled', () => {
    const env = loadEnv(validEnv);
    expect(env.APP_ENV).toBe('local');
    expect(env.COMMERCE_LIVE_ENABLED).toBe(false);
    expect(env.PAYMENTS_LIVE_ENABLED).toBe(false);
    expect(env.DATABASE_POOL_MAX).toBe(10);
    expect(env.DATABASE_LOCK_TIMEOUT_MS).toBe(2000);
  });

  it('fails closed when DATABASE_URL is missing', () => {
    expect(() => loadEnv({ APP_ENV: 'local', REDIS_URL: 'redis://localhost:6379' })).toThrow(
      /Invalid configuration/,
    );
  });

  it('rejects production live flags before gates are evidenced', () => {
    expect(() =>
      loadEnv({
        ...validEnv,
        APP_ENV: 'production',
        NODE_ENV: 'production',
        COMMERCE_LIVE_ENABLED: 'true',
      }),
    ).toThrow(/Live commerce/);
  });
});
