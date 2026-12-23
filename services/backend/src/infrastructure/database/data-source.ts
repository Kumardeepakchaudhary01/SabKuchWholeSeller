import { DataSource } from 'typeorm';

import { loadEnv } from '../../config/env.schema';
import { createTypeOrmOptions } from './typeorm-options';

export function createMigrationDataSource(): DataSource {
  const env = loadEnv();
  const migrationUrl = env.DATABASE_MIGRATION_URL ?? env.DATABASE_URL;
  return new DataSource(
    createTypeOrmOptions({
      databaseUrl: migrationUrl,
      poolMax: env.DATABASE_POOL_MAX,
      poolIdleMs: env.DATABASE_POOL_IDLE_MS,
      connectTimeoutMs: env.DATABASE_CONNECT_TIMEOUT_MS,
      statementTimeoutMs: env.DATABASE_STATEMENT_TIMEOUT_MS,
      lockTimeoutMs: env.DATABASE_LOCK_TIMEOUT_MS,
    }),
  );
}
