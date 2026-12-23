import { Client } from 'pg';
import { DataSource } from 'typeorm';

import { createTypeOrmOptions } from '../../infrastructure/database/typeorm-options';
import { loadLocalEnv } from '../load-local-env';

describe('database runtime roles', () => {
  beforeAll(async () => {
    loadLocalEnv();
    const dataSource = new DataSource(createTypeOrmOptions(process.env.DATABASE_MIGRATION_URL!));
    await dataSource.initialize();
    await dataSource.runMigrations({ transaction: 'all' });
    await dataSource.destroy();
  });

  it('keeps API and worker roles off superuser, ownership and BYPASSRLS', async () => {
    const client = new Client({ connectionString: process.env.DATABASE_MIGRATION_URL });
    await client.connect();
    try {
      const result = await client.query<{
        rolname: string;
        rolsuper: boolean;
        rolbypassrls: boolean;
      }>(
        `SELECT rolname, rolsuper, rolbypassrls
         FROM pg_roles
         WHERE rolname IN ('sabkuch_api', 'sabkuch_worker')`,
      );

      expect(result.rows).toHaveLength(2);
      for (const row of result.rows) {
        expect(row.rolsuper).toBe(false);
        expect(row.rolbypassrls).toBe(false);
      }

      const ownership = await client.query<{ owner: string }>(
        `SELECT pg_get_userbyid(c.relowner) AS owner
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'platform' AND c.relname = 'schema_bootstrap'`,
      );
      expect(ownership.rows[0]?.owner).toBe('sabkuch_migrator');

      const profileOwnership = await client.query<{ relname: string; owner: string }>(
        `SELECT n.nspname || '.' || c.relname AS relname, pg_get_userbyid(c.relowner) AS owner
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE (n.nspname, c.relname) IN (
           ('buyer', 'buyer_profile'),
           ('seller', 'seller_profile'),
           ('seller', 'seller_status_history')
         )`,
      );
      expect(profileOwnership.rows.length).toBe(3);
      for (const row of profileOwnership.rows) {
        expect(row.owner).toBe('sabkuch_migrator');
      }

      const platformOwnership = await client.query<{ relname: string; owner: string }>(
        `SELECT c.relname, pg_get_userbyid(c.relowner) AS owner
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname IN ('platform', 'audit')
           AND c.relkind = 'r'
           AND c.relname IN ('outbox_event', 'idempotency_record', 'feature_flag', 'operation_job', 'audit_event', 'consumer_inbox')`,
      );
      expect(platformOwnership.rows.length).toBe(6);
      for (const row of platformOwnership.rows) {
        expect(row.owner).toBe('sabkuch_migrator');
      }
    } finally {
      await client.end();
    }
  });
});
