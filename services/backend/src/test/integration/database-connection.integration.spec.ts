import { DataSource } from 'typeorm';

import { createTypeOrmOptions } from '../../infrastructure/database/typeorm-options';
import { loadLocalEnv } from '../load-local-env';

describe('database connection', () => {
  beforeAll(() => {
    loadLocalEnv();
  });

  it('connects with the runtime role, keeps synchronize disabled, and shuts the pool down', async () => {
    const databaseUrl = process.env.DATABASE_URL;
    expect(databaseUrl).toBeDefined();

    const options = createTypeOrmOptions({
      databaseUrl: databaseUrl!,
      poolMax: 2,
      poolIdleMs: 1000,
      connectTimeoutMs: 5000,
      statementTimeoutMs: 5000,
      lockTimeoutMs: 2000,
    });
    expect(options.synchronize).toBe(false);

    const dataSource = new DataSource(options);
    await dataSource.initialize();
    try {
      const result = await dataSource.query('SELECT current_user AS role, 1 AS ok');
      expect(result[0]?.role).toBe('sabkuch_api');
      expect(result[0]?.ok).toBe(1);
    } finally {
      await dataSource.destroy();
    }

    expect(dataSource.isInitialized).toBe(false);
  });
});
