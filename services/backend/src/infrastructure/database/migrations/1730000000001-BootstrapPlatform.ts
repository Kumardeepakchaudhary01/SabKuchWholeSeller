import type { MigrationInterface, QueryRunner } from 'typeorm';

const SCHEMAS = [
  'platform',
  'identity',
  'buyer',
  'seller',
  'compliance',
  'catalogue',
  'pricing',
  'inventory',
  'checkout',
  'orders',
  'procurement',
  'payments',
  'finance',
  'payouts',
  'logistics',
  'cases',
  'calls',
  'notifications',
  'search',
  'audit',
  'analytics',
] as const;

export class BootstrapPlatform1730000000001 implements MigrationInterface {
  name = 'BootstrapPlatform1730000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.assertRuntimeRolesAreConstrained(queryRunner);

    for (const schema of SCHEMAS) {
      await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS ${schema}`);
      await queryRunner.query(`ALTER SCHEMA ${schema} OWNER TO sabkuch_migrator`);
    }

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS platform.schema_bootstrap (
        id uuid PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now(),
        note text NOT NULL
      )
    `);
    await queryRunner.query(`ALTER TABLE platform.schema_bootstrap OWNER TO sabkuch_migrator`);
    await queryRunner.query(`
      INSERT INTO platform.schema_bootstrap (id, note)
      VALUES ('01900000-0000-7000-8000-000000000001', 'Phase 1 platform bootstrap')
      ON CONFLICT (id) DO NOTHING
    `);

    await queryRunner.query(`GRANT USAGE ON SCHEMA platform TO sabkuch_api, sabkuch_worker`);
    await queryRunner.query(
      `GRANT SELECT ON TABLE platform.schema_bootstrap TO sabkuch_api, sabkuch_worker`,
    );

    for (const schema of SCHEMAS) {
      await queryRunner.query(`GRANT USAGE ON SCHEMA ${schema} TO sabkuch_api, sabkuch_worker`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS platform.schema_bootstrap`);
    for (const schema of [...SCHEMAS].reverse()) {
      await queryRunner.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    }
  }

  private async assertRuntimeRolesAreConstrained(queryRunner: QueryRunner): Promise<void> {
    const rows = (await queryRunner.query(`
      SELECT rolname, rolsuper, rolbypassrls
      FROM pg_roles
      WHERE rolname IN ('sabkuch_api', 'sabkuch_worker', 'sabkuch_migrator')
    `)) as Array<{ rolname: string; rolsuper: boolean; rolbypassrls: boolean }>;

    if (rows.length !== 3) {
      throw new Error(
        'Required database roles sabkuch_migrator, sabkuch_api and sabkuch_worker are missing.',
      );
    }

    for (const row of rows) {
      if (row.rolsuper || row.rolbypassrls) {
        throw new Error(`Database role ${row.rolname} must not be superuser or BYPASSRLS.`);
      }
    }
  }
}
