import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ProfileRlsFoundation1730000000005 implements MigrationInterface {
  name = 'ProfileRlsFoundation1730000000005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.assertRuntimeRolesAreConstrained(queryRunner);

    await queryRunner.query(`
      CREATE TABLE buyer.buyer_profile (
        buyer_id uuid PRIMARY KEY,
        user_id uuid NOT NULL UNIQUE REFERENCES identity.user_profile (user_id),
        display_name text NULL,
        profile_status text NOT NULL,
        business_profile_complete boolean NOT NULL DEFAULT false,
        version integer NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT buyer_profile_status_chk CHECK (
          profile_status IN ('INCOMPLETE', 'ACTIVE', 'SUSPENDED')
        )
      )
    `);
    await queryRunner.query(`
      CREATE INDEX buyer_profile_user_id_idx ON buyer.buyer_profile (user_id)
    `);

    await queryRunner.query(`
      CREATE TABLE seller.seller_profile (
        seller_id uuid PRIMARY KEY,
        user_id uuid NOT NULL UNIQUE REFERENCES identity.user_profile (user_id),
        display_name text NULL,
        entity_type text NULL,
        lifecycle_state text NOT NULL,
        version integer NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT seller_profile_lifecycle_chk CHECK (
          lifecycle_state IN (
            'DRAFT',
            'SUBMITTED',
            'UNDER_REVIEW',
            'APPROVED',
            'REJECTED',
            'CORRECTION_REQUESTED',
            'SUSPENDED',
            'BLOCKED',
            'REVERIFICATION_REQUIRED'
          )
        )
      )
    `);
    await queryRunner.query(`
      CREATE INDEX seller_profile_user_id_idx ON seller.seller_profile (user_id)
    `);
    await queryRunner.query(`
      CREATE INDEX seller_profile_lifecycle_idx ON seller.seller_profile (lifecycle_state, updated_at)
    `);

    await queryRunner.query(`
      CREATE TABLE seller.seller_status_history (
        seller_status_history_id uuid PRIMARY KEY,
        seller_id uuid NOT NULL REFERENCES seller.seller_profile (seller_id),
        prior_state text NULL,
        new_state text NOT NULL,
        actor_user_id uuid NOT NULL,
        reason_code text NOT NULL,
        occurred_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX seller_status_history_seller_idx
      ON seller.seller_status_history (seller_id, occurred_at)
    `);

    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION buyer.reject_buyer_profile_reassignment()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        IF NEW.buyer_id <> OLD.buyer_id OR NEW.user_id <> OLD.user_id THEN
          RAISE EXCEPTION 'buyer profile ownership is immutable';
        END IF;
        RETURN NEW;
      END;
      $$
    `);
    await queryRunner.query(`
      CREATE TRIGGER buyer_profile_ownership_immutable
      BEFORE UPDATE ON buyer.buyer_profile
      FOR EACH ROW
      EXECUTE FUNCTION buyer.reject_buyer_profile_reassignment()
    `);

    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION seller.reject_seller_profile_reassignment()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        IF NEW.seller_id <> OLD.seller_id OR NEW.user_id <> OLD.user_id THEN
          RAISE EXCEPTION 'seller profile ownership is immutable';
        END IF;
        RETURN NEW;
      END;
      $$
    `);
    await queryRunner.query(`
      CREATE TRIGGER seller_profile_ownership_immutable
      BEFORE UPDATE ON seller.seller_profile
      FOR EACH ROW
      EXECUTE FUNCTION seller.reject_seller_profile_reassignment()
    `);
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION seller.reject_seller_status_history_mutation()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        RAISE EXCEPTION 'seller.seller_status_history is append-only';
      END;
      $$
    `);
    await queryRunner.query(`
      CREATE TRIGGER seller_status_history_append_only
      BEFORE UPDATE OR DELETE ON seller.seller_status_history
      FOR EACH ROW
      EXECUTE FUNCTION seller.reject_seller_status_history_mutation()
    `);

    for (const table of [
      'buyer.buyer_profile',
      'seller.seller_profile',
      'seller.seller_status_history',
    ]) {
      await queryRunner.query(`ALTER TABLE ${table} OWNER TO sabkuch_migrator`);
    }

    await queryRunner.query(`GRANT USAGE ON SCHEMA buyer, seller TO sabkuch_api, sabkuch_worker`);
    await queryRunner.query(
      `GRANT SELECT, INSERT, UPDATE ON TABLE buyer.buyer_profile, seller.seller_profile TO sabkuch_api`,
    );
    await queryRunner.query(
      `GRANT SELECT, INSERT ON TABLE seller.seller_status_history TO sabkuch_api`,
    );
    await queryRunner.query(
      `GRANT SELECT ON TABLE buyer.buyer_profile, seller.seller_profile, seller.seller_status_history TO sabkuch_worker`,
    );
    await queryRunner.query(
      `REVOKE DELETE ON TABLE buyer.buyer_profile, seller.seller_profile, seller.seller_status_history FROM sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `REVOKE UPDATE, DELETE ON TABLE seller.seller_status_history FROM sabkuch_api, sabkuch_worker`,
    );

    await this.enableTenantRls(
      queryRunner,
      'buyer.buyer_profile',
      'buyer_profile_isolation',
      'buyer_id',
      'app.buyer_id',
    );
    await this.enableTenantRls(
      queryRunner,
      'seller.seller_profile',
      'seller_profile_isolation',
      'seller_id',
      'app.seller_id',
    );
    await queryRunner.query(`ALTER TABLE seller.seller_status_history ENABLE ROW LEVEL SECURITY`);
    await queryRunner.query(`ALTER TABLE seller.seller_status_history FORCE ROW LEVEL SECURITY`);
    await queryRunner.query(`
      CREATE POLICY seller_status_history_isolation
      ON seller.seller_status_history
      FOR ALL
      USING (
        NULLIF(current_setting('app.seller_id', true), '') IS NOT NULL
        AND seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
      )
      WITH CHECK (
        NULLIF(current_setting('app.seller_id', true), '') IS NOT NULL
        AND seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
      )
    `);

    await this.assertForceRls(queryRunner);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS seller_status_history_append_only ON seller.seller_status_history`,
    );
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS seller.reject_seller_status_history_mutation()`,
    );
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS seller_profile_ownership_immutable ON seller.seller_profile`,
    );
    await queryRunner.query(`DROP FUNCTION IF EXISTS seller.reject_seller_profile_reassignment()`);
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS buyer_profile_ownership_immutable ON buyer.buyer_profile`,
    );
    await queryRunner.query(`DROP FUNCTION IF EXISTS buyer.reject_buyer_profile_reassignment()`);
    await queryRunner.query(`DROP TABLE IF EXISTS seller.seller_status_history`);
    await queryRunner.query(`DROP TABLE IF EXISTS seller.seller_profile`);
    await queryRunner.query(`DROP TABLE IF EXISTS buyer.buyer_profile`);
  }

  private async enableTenantRls(
    queryRunner: QueryRunner,
    table: string,
    policy: string,
    tenantColumn: string,
    settingName: string,
  ): Promise<void> {
    await queryRunner.query(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`);
    await queryRunner.query(`ALTER TABLE ${table} FORCE ROW LEVEL SECURITY`);
    await queryRunner.query(`
      CREATE POLICY ${policy}
      ON ${table}
      FOR ALL
      USING (
        NULLIF(current_setting('app.user_id', true), '') IS NOT NULL
        AND user_id = NULLIF(current_setting('app.user_id', true), '')::uuid
        AND (
          NULLIF(current_setting('${settingName}', true), '') IS NULL
          OR ${tenantColumn} = NULLIF(current_setting('${settingName}', true), '')::uuid
        )
      )
      WITH CHECK (
        NULLIF(current_setting('app.user_id', true), '') IS NOT NULL
        AND user_id = NULLIF(current_setting('app.user_id', true), '')::uuid
        AND (
          NULLIF(current_setting('${settingName}', true), '') IS NULL
          OR ${tenantColumn} = NULLIF(current_setting('${settingName}', true), '')::uuid
        )
      )
    `);
  }

  private async assertRuntimeRolesAreConstrained(queryRunner: QueryRunner): Promise<void> {
    const rows = (await queryRunner.query(`
      SELECT rolname, rolsuper, rolbypassrls
      FROM pg_roles
      WHERE rolname IN ('sabkuch_api', 'sabkuch_worker', 'sabkuch_migrator')
    `)) as Array<{ rolname: string; rolsuper: boolean; rolbypassrls: boolean }>;
    if (rows.length !== 3) {
      throw new Error('Required database roles are missing.');
    }
    for (const row of rows) {
      if (row.rolsuper || row.rolbypassrls) {
        throw new Error(`Database role ${row.rolname} must not be superuser or BYPASSRLS.`);
      }
    }
  }

  private async assertForceRls(queryRunner: QueryRunner): Promise<void> {
    const rows = (await queryRunner.query(`
      SELECT n.nspname || '.' || c.relname AS table_name, c.relrowsecurity, c.relforcerowsecurity
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE (n.nspname, c.relname) IN (
        ('buyer', 'buyer_profile'),
        ('seller', 'seller_profile'),
        ('seller', 'seller_status_history')
      )
    `)) as Array<{ table_name: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>;
    if (rows.length !== 3 || rows.some((row) => !row.relrowsecurity || !row.relforcerowsecurity)) {
      throw new Error('Buyer/Seller profile tables must have FORCE ROW LEVEL SECURITY.');
    }
  }
}
