import type { MigrationInterface, QueryRunner } from 'typeorm';

const PERMISSIONS: Array<[string, string]> = [
  ['identity.me.read', 'Read the authenticated identity summary'],
  ['identity.session.logout', 'Revoke the current application session'],
  ['identity.role.switch', 'Switch the active Buyer or Seller role context'],
  ['buyer.profile.read', 'Read the Buyer profile'],
  ['buyer.profile.update', 'Update the Buyer profile'],
  ['buyer.order.read', 'Read Buyer orders'],
  ['buyer.cart.manage', 'Manage the Buyer cart'],
  ['seller.profile.read', 'Read the Seller profile'],
  ['seller.profile.update', 'Update the Seller profile'],
  ['seller.purchase_order.read', 'Read Seller purchase orders'],
  ['seller.purchase_order.manage', 'Manage Seller purchase orders'],
  ['seller.product.manage', 'Manage Seller products'],
  ['admin.dashboard.read', 'Read the Admin dashboard'],
  ['admin.buyer.manage', 'Manage Buyer accounts'],
  ['admin.seller.review', 'Review Seller onboarding'],
  ['admin.order.manage', 'Manage orders as Admin'],
  ['admin.finance.read', 'Read Admin finance views'],
  ['admin.access.manage', 'Manage Admin access grants'],
];

const ROLE_PERMISSIONS: Array<[string, string]> = [
  ['BUYER', 'identity.me.read'],
  ['BUYER', 'identity.session.logout'],
  ['BUYER', 'identity.role.switch'],
  ['BUYER', 'buyer.profile.read'],
  ['BUYER', 'buyer.profile.update'],
  ['BUYER', 'buyer.order.read'],
  ['BUYER', 'buyer.cart.manage'],
  ['SELLER', 'identity.me.read'],
  ['SELLER', 'identity.session.logout'],
  ['SELLER', 'identity.role.switch'],
  ['SELLER', 'seller.profile.read'],
  ['SELLER', 'seller.profile.update'],
  ['SELLER', 'seller.purchase_order.read'],
  ['SELLER', 'seller.purchase_order.manage'],
  ['SELLER', 'seller.product.manage'],
  ['ADMIN', 'identity.me.read'],
  ['ADMIN', 'identity.session.logout'],
  ['ADMIN', 'admin.dashboard.read'],
  ['ADMIN', 'admin.buyer.manage'],
  ['ADMIN', 'admin.seller.review'],
  ['ADMIN', 'admin.order.manage'],
  ['ADMIN', 'admin.finance.read'],
  ['ADMIN', 'admin.access.manage'],
];

export class IdentityFoundation1730000000004 implements MigrationInterface {
  name = 'IdentityFoundation1730000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE identity.user_profile (
        user_id uuid PRIMARY KEY,
        cognito_sub text NOT NULL,
        identity_kind text NOT NULL,
        status text NOT NULL,
        role_version integer NOT NULL DEFAULT 1,
        version integer NOT NULL DEFAULT 1,
        last_authenticated_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT user_profile_cognito_sub_unique UNIQUE (cognito_sub),
        CONSTRAINT user_profile_identity_kind_chk CHECK (identity_kind IN ('MOBILE', 'ADMIN')),
        CONSTRAINT user_profile_status_chk CHECK (
          status IN ('ACTIVE', 'SUSPENDED', 'DISABLED', 'DELETION_PENDING')
        )
      )
    `);

    await queryRunner.query(`
      CREATE TABLE identity.role (
        role_code text PRIMARY KEY,
        CONSTRAINT role_code_chk CHECK (role_code IN ('BUYER', 'SELLER', 'ADMIN'))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE identity.permission (
        permission_code text PRIMARY KEY,
        description text NOT NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE identity.role_permission (
        role_code text NOT NULL REFERENCES identity.role (role_code),
        permission_code text NOT NULL REFERENCES identity.permission (permission_code),
        PRIMARY KEY (role_code, permission_code)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE identity.role_grant (
        role_grant_id uuid PRIMARY KEY,
        user_id uuid NOT NULL REFERENCES identity.user_profile (user_id),
        role_code text NOT NULL REFERENCES identity.role (role_code),
        scope_type text NOT NULL,
        scope_id uuid NULL,
        status text NOT NULL,
        seller_access_status text NULL,
        granted_by text NOT NULL,
        granted_at timestamptz NOT NULL DEFAULT now(),
        revoked_at timestamptz NULL,
        expires_at timestamptz NULL,
        version integer NOT NULL DEFAULT 1,
        CONSTRAINT role_grant_status_chk CHECK (status IN ('ACTIVE', 'REVOKED', 'EXPIRED', 'INACTIVE')),
        CONSTRAINT role_grant_seller_access_chk CHECK (
          seller_access_status IS NULL OR seller_access_status IN ('PENDING', 'APPROVED')
        )
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX role_grant_active_unique
      ON identity.role_grant (
        user_id,
        role_code,
        scope_type,
        COALESCE(scope_id, '00000000-0000-0000-0000-000000000000'::uuid)
      )
      WHERE status = 'ACTIVE'
    `);
    await queryRunner.query(`
      CREATE INDEX role_grant_user_status_idx ON identity.role_grant (user_id, status)
    `);

    await queryRunner.query(`
      CREATE TABLE identity.admin_identity (
        admin_id uuid PRIMARY KEY,
        user_id uuid NOT NULL UNIQUE REFERENCES identity.user_profile (user_id),
        status text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT admin_identity_status_chk CHECK (status IN ('ACTIVE', 'SUSPENDED', 'DISABLED'))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE identity.session (
        session_id uuid PRIMARY KEY,
        user_id uuid NOT NULL REFERENCES identity.user_profile (user_id),
        token_jti_hash text NOT NULL,
        status text NOT NULL,
        active_role text NULL,
        expires_at timestamptz NOT NULL,
        revoked_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT session_token_jti_hash_unique UNIQUE (token_jti_hash),
        CONSTRAINT session_status_chk CHECK (status IN ('ACTIVE', 'REVOKED', 'EXPIRED')),
        CONSTRAINT session_active_role_chk CHECK (
          active_role IS NULL OR active_role IN ('BUYER', 'SELLER', 'ADMIN')
        )
      )
    `);
    await queryRunner.query(`
      CREATE INDEX session_user_status_idx ON identity.session (user_id, status)
    `);

    await queryRunner.query(`
      CREATE TABLE identity.session_audit (
        session_audit_id uuid PRIMARY KEY,
        session_id uuid NOT NULL,
        user_id uuid NOT NULL,
        event_type text NOT NULL,
        role_version integer NOT NULL,
        device_ref text NULL,
        occurred_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX session_audit_user_idx ON identity.session_audit (user_id, occurred_at)
    `);
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION identity.reject_session_audit_mutation()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        RAISE EXCEPTION 'identity.session_audit is append-only';
      END;
      $$
    `);
    await queryRunner.query(`
      CREATE TRIGGER session_audit_append_only
      BEFORE UPDATE OR DELETE ON identity.session_audit
      FOR EACH ROW
      EXECUTE FUNCTION identity.reject_session_audit_mutation()
    `);

    for (const table of [
      'identity.user_profile',
      'identity.role',
      'identity.permission',
      'identity.role_permission',
      'identity.role_grant',
      'identity.admin_identity',
      'identity.session',
      'identity.session_audit',
    ]) {
      await queryRunner.query(`ALTER TABLE ${table} OWNER TO sabkuch_migrator`);
    }

    await queryRunner.query(`GRANT USAGE ON SCHEMA identity TO sabkuch_api, sabkuch_worker`);
    await queryRunner.query(
      `GRANT SELECT, INSERT, UPDATE ON TABLE identity.user_profile, identity.role_grant, identity.admin_identity, identity.session TO sabkuch_api`,
    );
    await queryRunner.query(
      `GRANT SELECT ON TABLE identity.role, identity.permission, identity.role_permission TO sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `GRANT SELECT, INSERT ON TABLE identity.session_audit TO sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `GRANT SELECT ON TABLE identity.user_profile, identity.role_grant, identity.admin_identity, identity.session TO sabkuch_worker`,
    );
    await queryRunner.query(
      `REVOKE UPDATE, DELETE ON TABLE identity.session_audit FROM sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `REVOKE DELETE ON TABLE identity.user_profile, identity.role_grant, identity.admin_identity, identity.session FROM sabkuch_api, sabkuch_worker`,
    );

    await queryRunner.query(
      `INSERT INTO identity.role (role_code) VALUES ('BUYER'), ('SELLER'), ('ADMIN')`,
    );
    for (const [code, description] of PERMISSIONS) {
      await queryRunner.query(
        `INSERT INTO identity.permission (permission_code, description) VALUES ($1, $2)`,
        [code, description],
      );
    }
    for (const [role, permission] of ROLE_PERMISSIONS) {
      await queryRunner.query(
        `INSERT INTO identity.role_permission (role_code, permission_code) VALUES ($1, $2)`,
        [role, permission],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS session_audit_append_only ON identity.session_audit`,
    );
    await queryRunner.query(`DROP FUNCTION IF EXISTS identity.reject_session_audit_mutation()`);
    await queryRunner.query(`DROP TABLE IF EXISTS identity.session_audit`);
    await queryRunner.query(`DROP TABLE IF EXISTS identity.session`);
    await queryRunner.query(`DROP TABLE IF EXISTS identity.admin_identity`);
    await queryRunner.query(`DROP TABLE IF EXISTS identity.role_grant`);
    await queryRunner.query(`DROP TABLE IF EXISTS identity.role_permission`);
    await queryRunner.query(`DROP TABLE IF EXISTS identity.permission`);
    await queryRunner.query(`DROP TABLE IF EXISTS identity.role`);
    await queryRunner.query(`DROP TABLE IF EXISTS identity.user_profile`);
  }
}
