import { Client } from 'pg';
import { DataSource } from 'typeorm';

import { createTypeOrmOptions } from '../../infrastructure/database/typeorm-options';
import { loadLocalEnv } from '../load-local-env';

async function resetDatabase(migrationUrl: string): Promise<void> {
  const client = new Client({ connectionString: migrationUrl });
  await client.connect();
  try {
    await client.query(`
      DROP TABLE IF EXISTS compliance.compliance_decision CASCADE;
      DROP TABLE IF EXISTS compliance.verification_document CASCADE;
      DROP TABLE IF EXISTS compliance.verification_case CASCADE;
      DROP TABLE IF EXISTS document.document_object CASCADE;
      DROP TABLE IF EXISTS document.upload_session CASCADE;
      DROP TABLE IF EXISTS seller.seller_beneficiary CASCADE;
      DROP TABLE IF EXISTS seller.seller_onboarding_profile CASCADE;
      DROP TABLE IF EXISTS seller.seller_status_history CASCADE;
      DROP TABLE IF EXISTS seller.seller_profile CASCADE;
      DROP TABLE IF EXISTS buyer.buyer_profile CASCADE;
      DROP TABLE IF EXISTS identity.session_audit CASCADE;
      DROP TABLE IF EXISTS identity.session CASCADE;
      DROP TABLE IF EXISTS identity.admin_identity CASCADE;
      DROP TABLE IF EXISTS identity.role_grant CASCADE;
      DROP TABLE IF EXISTS identity.role_permission CASCADE;
      DROP TABLE IF EXISTS identity.permission CASCADE;
      DROP TABLE IF EXISTS identity.role CASCADE;
      DROP TABLE IF EXISTS identity.user_profile CASCADE;
      DROP TABLE IF EXISTS audit.audit_event CASCADE;
      DROP TABLE IF EXISTS platform.consumer_inbox CASCADE;
      DROP TABLE IF EXISTS platform.operation_job CASCADE;
      DROP TABLE IF EXISTS platform.feature_flag CASCADE;
      DROP TABLE IF EXISTS platform.idempotency_record CASCADE;
      DROP TABLE IF EXISTS platform.outbox_event CASCADE;
      DROP TABLE IF EXISTS platform.schema_bootstrap CASCADE;
      DROP TABLE IF EXISTS public.typeorm_migrations CASCADE;
    `);
  } finally {
    await client.end();
  }
}

describe('TypeORM migrations', () => {
  beforeAll(() => {
    loadLocalEnv();
  });

  it('applies from empty, rolls back the last migration, and re-applies with synchronize disabled', async () => {
    const migrationUrl = process.env.DATABASE_MIGRATION_URL;
    expect(migrationUrl).toBeDefined();

    await resetDatabase(migrationUrl!);

    const options = createTypeOrmOptions(migrationUrl!);
    expect(options.synchronize).toBe(false);

    const dataSource = new DataSource(options);
    await dataSource.initialize();
    try {
      const applied = await dataSource.runMigrations({ transaction: 'all' });
      expect(applied.map((migration) => migration.name)).toEqual([
        'BootstrapPlatform1730000000001',
        'PlatformFoundation1730000000002',
        'ApiFoundation1730000000003',
        'IdentityFoundation1730000000004',
        'ProfileRlsFoundation1730000000005',
        'ProfileProvisioningCorrection1730000000006',
        'SellerOnboardingDocuments1730000000007',
        'SellerLifecycleTransitionGuard1730000000008',
        'DocumentEvidenceSupersession1730000000009',
      ]);
      expect(await dataSource.showMigrations()).toBe(false);

      await dataSource.undoLastMigration({ transaction: 'all' });
      expect(await dataSource.showMigrations()).toBe(true);

      const afterRollback = new Client({ connectionString: migrationUrl });
      await afterRollback.connect();
      try {
        const missing = await afterRollback.query(
          `SELECT to_regclass('buyer.buyer_profile') AS buyer, to_regclass('identity.user_profile') AS identity, to_regclass('platform.consumer_inbox') AS inbox, to_regclass('platform.outbox_event') AS outbox, to_regclass('platform.schema_bootstrap') AS bootstrap`,
        );
        expect(missing.rows[0]?.buyer).toMatch(/buyer_profile$/);
        expect(missing.rows[0]?.identity).toMatch(/user_profile$/);
        expect(missing.rows[0]?.inbox).toMatch(/consumer_inbox$/);
        expect(missing.rows[0]?.outbox).toMatch(/outbox_event$/);
        expect(missing.rows[0]?.bootstrap).toMatch(/schema_bootstrap$/);
      } finally {
        await afterRollback.end();
      }

      await dataSource.runMigrations({ transaction: 'all' });
      expect(await dataSource.showMigrations()).toBe(false);

      await dataSource.runMigrations({ transaction: 'all' });
      expect(await dataSource.showMigrations()).toBe(false);
    } finally {
      await dataSource.destroy();
    }

    const client = new Client({ connectionString: migrationUrl });
    await client.connect();
    try {
      const tables = await client.query<{ table_name: string }>(
        `SELECT table_schema || '.' || table_name AS table_name
         FROM information_schema.tables
         WHERE table_schema IN ('platform', 'audit', 'identity', 'buyer', 'seller', 'document', 'compliance')
         ORDER BY 1`,
      );
      expect(tables.rows.map((row) => row.table_name)).toEqual(
        expect.arrayContaining([
          'audit.audit_event',
          'platform.feature_flag',
          'platform.idempotency_record',
          'platform.operation_job',
          'platform.consumer_inbox',
          'platform.outbox_event',
          'platform.schema_bootstrap',
          'identity.user_profile',
          'identity.role_grant',
          'identity.session',
          'identity.admin_identity',
          'buyer.buyer_profile',
          'seller.seller_profile',
          'seller.seller_status_history',
          'seller.seller_onboarding_profile',
          'document.document_object',
          'compliance.verification_case',
        ]),
      );

      const flags = await client.query<{ flag_key: string; enabled: boolean }>(
        `SELECT flag_key, enabled FROM platform.feature_flag ORDER BY flag_key`,
      );
      expect(flags.rows.length).toBeGreaterThanOrEqual(8);
      expect(flags.rows.every((row) => row.enabled === false)).toBe(true);
    } finally {
      await client.end();
    }
  });
});
