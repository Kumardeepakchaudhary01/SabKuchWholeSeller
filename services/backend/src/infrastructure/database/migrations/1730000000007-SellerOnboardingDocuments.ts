import type { MigrationInterface, QueryRunner } from 'typeorm';

const PERMISSIONS: Array<[string, string]> = [
  ['seller.onboarding.read', 'Read own Seller onboarding status'],
  ['seller.onboarding.update', 'Update own Seller onboarding draft'],
  ['seller.onboarding.submit', 'Submit own Seller onboarding'],
  ['seller.document.upload', 'Create and complete own Seller document uploads'],
  ['seller.document.read', 'Read own Seller document upload status'],
  ['seller.read', 'Read Seller onboarding queue and safe Seller summaries'],
  ['compliance.case.read', 'Read Seller verification cases'],
  ['compliance.case.update', 'Record Seller verification decisions'],
  ['document.view', 'Issue short-lived access to a clean review document'],
];

const ROLE_PERMISSIONS: Array<[string, string]> = [
  ['SELLER', 'seller.onboarding.read'],
  ['SELLER', 'seller.onboarding.update'],
  ['SELLER', 'seller.onboarding.submit'],
  ['SELLER', 'seller.document.upload'],
  ['SELLER', 'seller.document.read'],
  ['ADMIN', 'seller.read'],
  ['ADMIN', 'compliance.case.read'],
  ['ADMIN', 'compliance.case.update'],
  ['ADMIN', 'document.view'],
];

export class SellerOnboardingDocuments1730000000007 implements MigrationInterface {
  name = 'SellerOnboardingDocuments1730000000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS document`);
    await queryRunner.query(`ALTER SCHEMA document OWNER TO sabkuch_migrator`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS compliance`);
    await queryRunner.query(`ALTER SCHEMA compliance OWNER TO sabkuch_migrator`);

    await queryRunner.query(`
      CREATE TABLE seller.seller_onboarding_profile (
        seller_id uuid PRIMARY KEY REFERENCES seller.seller_profile (seller_id),
        user_id uuid NOT NULL UNIQUE,
        legal_name_ciphertext text NULL,
        legal_name_nonce text NULL,
        legal_name_tag text NULL,
        trade_name text NULL,
        entity_type text NULL,
        contact_name text NULL,
        gstin_ciphertext text NULL,
        gstin_nonce text NULL,
        gstin_tag text NULL,
        gstin_masked text NULL,
        gstin_lookup_hash text NULL,
        pan_ciphertext text NULL,
        pan_nonce text NULL,
        pan_tag text NULL,
        pan_masked text NULL,
        pan_lookup_hash text NULL,
        fssai_number text NULL,
        fssai_expires_on date NULL,
        gst_verification_status text NOT NULL DEFAULT 'NOT_STARTED',
        pan_verification_status text NOT NULL DEFAULT 'NOT_STARTED',
        fssai_verification_status text NOT NULL DEFAULT 'NOT_STARTED',
        registered_address_ciphertext text NULL,
        registered_address_nonce text NULL,
        registered_address_tag text NULL,
        pickup_address_ciphertext text NULL,
        pickup_address_nonce text NULL,
        pickup_address_tag text NULL,
        encrypted_data_key text NULL,
        kms_key_ref text NULL,
        agreements_version text NULL,
        agreements_accepted_at timestamptz NULL,
        version integer NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT seller_onboarding_gst_status_chk CHECK (
          gst_verification_status IN ('NOT_STARTED', 'UNVERIFIED', 'PENDING', 'VERIFIED', 'FAILED')
        ),
        CONSTRAINT seller_onboarding_pan_status_chk CHECK (
          pan_verification_status IN ('NOT_STARTED', 'UNVERIFIED', 'PENDING', 'VERIFIED', 'FAILED')
        ),
        CONSTRAINT seller_onboarding_fssai_status_chk CHECK (
          fssai_verification_status IN ('NOT_STARTED', 'UNVERIFIED', 'PENDING', 'VERIFIED', 'FAILED')
        )
      )
    `);

    await queryRunner.query(`
      CREATE TABLE seller.seller_beneficiary (
        beneficiary_id uuid PRIMARY KEY,
        seller_id uuid NOT NULL REFERENCES seller.seller_profile (seller_id),
        user_id uuid NOT NULL,
        version_number integer NOT NULL,
        account_holder_ciphertext text NOT NULL,
        account_holder_nonce text NOT NULL,
        account_holder_tag text NOT NULL,
        bank_name text NOT NULL,
        account_number_ciphertext text NOT NULL,
        account_number_nonce text NOT NULL,
        account_number_tag text NOT NULL,
        account_suffix text NOT NULL,
        ifsc text NOT NULL,
        encrypted_data_key text NOT NULL,
        kms_key_ref text NOT NULL,
        verification_status text NOT NULL,
        status text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT seller_beneficiary_version_unique UNIQUE (seller_id, version_number),
        CONSTRAINT seller_beneficiary_verification_chk CHECK (
          verification_status IN ('UNVERIFIED', 'PENDING', 'VERIFIED', 'FAILED')
        ),
        CONSTRAINT seller_beneficiary_status_chk CHECK (status IN ('DRAFT', 'SUPERSEDED'))
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX seller_beneficiary_active_unique
      ON seller.seller_beneficiary (seller_id)
      WHERE status = 'DRAFT'
    `);

    await queryRunner.query(`
      CREATE TABLE document.upload_session (
        upload_id uuid PRIMARY KEY,
        seller_id uuid NOT NULL,
        user_id uuid NOT NULL,
        document_type text NOT NULL,
        object_key text NOT NULL UNIQUE,
        declared_mime text NOT NULL,
        declared_size_bytes integer NOT NULL,
        declared_checksum_sha256 text NOT NULL,
        original_filename text NOT NULL,
        status text NOT NULL,
        expires_at timestamptz NOT NULL,
        version integer NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT upload_session_status_chk CHECK (
          status IN ('CREATED', 'COMPLETED', 'EXPIRED', 'REJECTED')
        ),
        CONSTRAINT upload_session_size_chk CHECK (declared_size_bytes > 0)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX upload_session_seller_idx ON document.upload_session (seller_id, created_at)
    `);

    await queryRunner.query(`
      CREATE TABLE document.document_object (
        document_id uuid PRIMARY KEY,
        upload_id uuid NOT NULL UNIQUE REFERENCES document.upload_session (upload_id),
        seller_id uuid NOT NULL,
        user_id uuid NOT NULL,
        document_type text NOT NULL,
        quarantine_object_key text NOT NULL,
        clean_object_key text NULL,
        checksum_sha256 text NOT NULL,
        mime_type text NOT NULL,
        size_bytes integer NOT NULL,
        scan_state text NOT NULL,
        storage_state text NOT NULL,
        version integer NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT document_object_scan_chk CHECK (
          scan_state IN ('PENDING', 'SCANNING', 'CLEAN', 'REJECTED', 'FAILED')
        ),
        CONSTRAINT document_object_storage_chk CHECK (
          storage_state IN ('QUARANTINED', 'CLEAN', 'REJECTED')
        )
      )
    `);
    await queryRunner.query(`
      CREATE INDEX document_object_seller_idx ON document.document_object (seller_id, scan_state)
    `);

    await queryRunner.query(`
      CREATE TABLE compliance.verification_case (
        case_id uuid PRIMARY KEY,
        seller_id uuid NOT NULL,
        user_id uuid NOT NULL,
        case_state text NOT NULL,
        rule_version text NOT NULL,
        assigned_reviewer_id uuid NULL,
        seller_visible_message text NULL,
        internal_note text NULL,
        version integer NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT verification_case_state_chk CHECK (
          case_state IN (
            'DRAFT',
            'SUBMITTED',
            'UNDER_REVIEW',
            'APPROVED',
            'REJECTED',
            'CORRECTION_REQUESTED',
            'BLOCKED'
          )
        )
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX verification_case_open_seller_unique
      ON compliance.verification_case (seller_id)
      WHERE case_state IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CORRECTION_REQUESTED')
    `);

    await queryRunner.query(`
      CREATE TABLE compliance.verification_document (
        verification_document_id uuid PRIMARY KEY,
        case_id uuid NOT NULL REFERENCES compliance.verification_case (case_id),
        document_id uuid NOT NULL REFERENCES document.document_object (document_id),
        seller_id uuid NOT NULL,
        user_id uuid NOT NULL,
        document_type text NOT NULL,
        review_state text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT verification_document_unique UNIQUE (case_id, document_id),
        CONSTRAINT verification_document_review_chk CHECK (
          review_state IN ('ATTACHED', 'ACCEPTED', 'REJECTED', 'CORRECTION_REQUESTED')
        )
      )
    `);

    await queryRunner.query(`
      CREATE TABLE compliance.compliance_decision (
        decision_id uuid PRIMARY KEY,
        case_id uuid NOT NULL REFERENCES compliance.verification_case (case_id),
        seller_id uuid NOT NULL,
        user_id uuid NOT NULL,
        actor_user_id uuid NOT NULL,
        decision text NOT NULL,
        reason_code text NOT NULL,
        seller_visible_message text NULL,
        occurred_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT compliance_decision_chk CHECK (
          decision IN ('START_REVIEW', 'APPROVE', 'REJECT', 'REQUEST_CORRECTION', 'BLOCK')
        )
      )
    `);

    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION compliance.reject_compliance_decision_mutation()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        RAISE EXCEPTION 'compliance.compliance_decision is append-only';
      END;
      $$
    `);
    await queryRunner.query(`
      CREATE TRIGGER compliance_decision_append_only
      BEFORE UPDATE OR DELETE ON compliance.compliance_decision
      FOR EACH ROW
      EXECUTE FUNCTION compliance.reject_compliance_decision_mutation()
    `);

    for (const table of [
      'seller.seller_onboarding_profile',
      'seller.seller_beneficiary',
      'document.upload_session',
      'document.document_object',
      'compliance.verification_case',
      'compliance.verification_document',
      'compliance.compliance_decision',
    ]) {
      await queryRunner.query(`ALTER TABLE ${table} OWNER TO sabkuch_migrator`);
    }

    await queryRunner.query(
      `GRANT USAGE ON SCHEMA document, compliance TO sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `GRANT SELECT, INSERT, UPDATE ON TABLE
         seller.seller_onboarding_profile,
         seller.seller_beneficiary,
         document.upload_session,
         document.document_object,
         compliance.verification_case,
         compliance.verification_document
       TO sabkuch_api`,
    );
    await queryRunner.query(
      `GRANT SELECT, INSERT ON TABLE compliance.compliance_decision TO sabkuch_api`,
    );
    await queryRunner.query(
      `GRANT SELECT, UPDATE ON TABLE document.document_object TO sabkuch_worker`,
    );
    await queryRunner.query(
      `REVOKE DELETE ON TABLE
         seller.seller_onboarding_profile,
         seller.seller_beneficiary,
         document.upload_session,
         document.document_object,
         compliance.verification_case,
         compliance.verification_document,
         compliance.compliance_decision
       FROM sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `REVOKE UPDATE, DELETE ON TABLE compliance.compliance_decision FROM sabkuch_api, sabkuch_worker`,
    );

    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION seller.transition_lifecycle(
        p_seller_id uuid,
        p_expected_version integer,
        p_next_state text,
        p_updated_at timestamptz
      )
      RETURNS integer
      LANGUAGE plpgsql
      SECURITY DEFINER
      SET search_path = seller, pg_temp
      AS $$
      DECLARE
        updated integer;
      BEGIN
        IF NULLIF(current_setting('app.seller_id', true), '') IS NULL
           OR NULLIF(current_setting('app.seller_id', true), '')::uuid <> p_seller_id THEN
          RAISE EXCEPTION 'seller.transition_lifecycle tenant mismatch';
        END IF;
        IF p_next_state NOT IN (
          'DRAFT',
          'SUBMITTED',
          'UNDER_REVIEW',
          'APPROVED',
          'REJECTED',
          'CORRECTION_REQUESTED',
          'SUSPENDED',
          'BLOCKED',
          'REVERIFICATION_REQUIRED'
        ) THEN
          RAISE EXCEPTION 'seller.transition_lifecycle invalid state';
        END IF;
        UPDATE seller.seller_profile
        SET lifecycle_state = p_next_state,
            version = p_expected_version + 1,
            updated_at = p_updated_at
        WHERE seller_id = p_seller_id
          AND version = p_expected_version;
        GET DIAGNOSTICS updated = ROW_COUNT;
        RETURN updated;
      END;
      $$
    `);
    await queryRunner.query(
      `ALTER FUNCTION seller.transition_lifecycle(uuid, integer, text, timestamptz) OWNER TO sabkuch_migrator`,
    );
    await queryRunner.query(
      `REVOKE ALL ON FUNCTION seller.transition_lifecycle(uuid, integer, text, timestamptz) FROM PUBLIC`,
    );
    await queryRunner.query(
      `GRANT EXECUTE ON FUNCTION seller.transition_lifecycle(uuid, integer, text, timestamptz) TO sabkuch_api`,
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

    await this.enableOwnerRls(
      queryRunner,
      'seller.seller_onboarding_profile',
      'seller_onboarding_isolation',
    );
    await this.enableOwnerRls(
      queryRunner,
      'seller.seller_beneficiary',
      'seller_beneficiary_isolation',
    );
    await this.enableOwnerRls(queryRunner, 'document.upload_session', 'upload_session_isolation');
    await this.enableOwnerRls(queryRunner, 'document.document_object', 'document_object_isolation');
    await this.enableOwnerRls(
      queryRunner,
      'compliance.verification_case',
      'verification_case_isolation',
    );
    await this.enableOwnerRls(
      queryRunner,
      'compliance.verification_document',
      'verification_document_isolation',
    );
    await this.enableOwnerRls(
      queryRunner,
      'compliance.compliance_decision',
      'compliance_decision_isolation',
    );

    await queryRunner.query(`
      CREATE POLICY seller_profile_admin_queue
      ON seller.seller_profile
      FOR SELECT
      USING (NULLIF(current_setting('app.admin_review', true), '') = 'true')
    `);
    await queryRunner.query(`
      CREATE POLICY seller_onboarding_admin_queue
      ON seller.seller_onboarding_profile
      FOR SELECT
      USING (NULLIF(current_setting('app.admin_review', true), '') = 'true')
    `);
    await queryRunner.query(`
      CREATE POLICY verification_case_admin_queue
      ON compliance.verification_case
      FOR SELECT
      USING (NULLIF(current_setting('app.admin_review', true), '') = 'true')
    `);

    await this.enableAdminScopedRls(
      queryRunner,
      'seller.seller_profile',
      'seller_profile_admin_scope',
    );
    await this.enableAdminScopedRls(
      queryRunner,
      'seller.seller_status_history',
      'seller_status_history_admin_scope',
    );
    await this.enableAdminScopedRls(
      queryRunner,
      'seller.seller_onboarding_profile',
      'seller_onboarding_admin_scope',
    );
    await this.enableAdminScopedRls(
      queryRunner,
      'seller.seller_beneficiary',
      'seller_beneficiary_admin_scope',
    );
    await this.enableAdminScopedRls(
      queryRunner,
      'document.upload_session',
      'upload_session_admin_scope',
    );
    await this.enableAdminScopedRls(
      queryRunner,
      'document.document_object',
      'document_object_admin_scope',
    );
    await this.enableAdminScopedRls(
      queryRunner,
      'compliance.verification_case',
      'verification_case_admin_scope',
    );
    await this.enableAdminScopedRls(
      queryRunner,
      'compliance.verification_document',
      'verification_document_admin_scope',
    );
    await this.enableAdminScopedRls(
      queryRunner,
      'compliance.compliance_decision',
      'compliance_decision_admin_scope',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS seller.transition_lifecycle(uuid, integer, text, timestamptz)`,
    );
    await queryRunner.query(
      `DROP POLICY IF EXISTS seller_profile_admin_queue ON seller.seller_profile`,
    );
    await queryRunner.query(
      `DROP POLICY IF EXISTS seller_profile_admin_scope ON seller.seller_profile`,
    );
    await queryRunner.query(
      `DROP POLICY IF EXISTS seller_status_history_admin_scope ON seller.seller_status_history`,
    );
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS compliance_decision_append_only ON compliance.compliance_decision`,
    );
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS compliance.reject_compliance_decision_mutation()`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS compliance.compliance_decision`);
    await queryRunner.query(`DROP TABLE IF EXISTS compliance.verification_document`);
    await queryRunner.query(`DROP TABLE IF EXISTS compliance.verification_case`);
    await queryRunner.query(`DROP TABLE IF EXISTS document.document_object`);
    await queryRunner.query(`DROP TABLE IF EXISTS document.upload_session`);
    await queryRunner.query(`DROP TABLE IF EXISTS seller.seller_beneficiary`);
    await queryRunner.query(`DROP TABLE IF EXISTS seller.seller_onboarding_profile`);
    await queryRunner.query(
      `DELETE FROM identity.role_permission WHERE permission_code = ANY($1::text[])`,
      [PERMISSIONS.map(([code]) => code)],
    );
    await queryRunner.query(
      `DELETE FROM identity.permission WHERE permission_code = ANY($1::text[])`,
      [PERMISSIONS.map(([code]) => code)],
    );
  }

  private async enableOwnerRls(
    queryRunner: QueryRunner,
    table: string,
    policy: string,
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
          NULLIF(current_setting('app.seller_id', true), '') IS NULL
          OR seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
        )
      )
      WITH CHECK (
        NULLIF(current_setting('app.user_id', true), '') IS NOT NULL
        AND user_id = NULLIF(current_setting('app.user_id', true), '')::uuid
        AND (
          NULLIF(current_setting('app.seller_id', true), '') IS NULL
          OR seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
        )
      )
    `);
  }

  private async enableAdminScopedRls(
    queryRunner: QueryRunner,
    table: string,
    policy: string,
  ): Promise<void> {
    await queryRunner.query(`
      CREATE POLICY ${policy}
      ON ${table}
      FOR ALL
      USING (
        NULLIF(current_setting('app.admin_review', true), '') = 'true'
        AND NULLIF(current_setting('app.seller_id', true), '') IS NOT NULL
        AND seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
      )
      WITH CHECK (
        NULLIF(current_setting('app.admin_review', true), '') = 'true'
        AND NULLIF(current_setting('app.seller_id', true), '') IS NOT NULL
        AND seller_id = NULLIF(current_setting('app.seller_id', true), '')::uuid
      )
    `);
  }
}
