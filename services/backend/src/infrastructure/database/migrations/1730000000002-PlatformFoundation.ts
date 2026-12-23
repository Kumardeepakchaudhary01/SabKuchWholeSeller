import type { MigrationInterface, QueryRunner } from 'typeorm';

const LIVE_FLAGS = [
  'COMMERCE_LIVE_ENABLED',
  'PAYMENTS_LIVE_ENABLED',
  'INVOICES_LIVE_ENABLED',
  'REFUNDS_LIVE_ENABLED',
  'PAYOUTS_LIVE_ENABLED',
  'OBD_LIVE_ENABLED',
  'AGORA_LIVE_ENABLED',
  'DOCUMENT_REVIEW_ENABLED',
] as const;

export class PlatformFoundation1730000000002 implements MigrationInterface {
  name = 'PlatformFoundation1730000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE platform.outbox_event (
        event_id uuid PRIMARY KEY,
        event_type text NOT NULL,
        schema_version integer NOT NULL CHECK (schema_version >= 1),
        occurred_at timestamptz NOT NULL,
        recorded_at timestamptz NOT NULL,
        aggregate_type text NOT NULL,
        aggregate_id uuid NOT NULL,
        aggregate_version bigint NOT NULL CHECK (aggregate_version >= 1),
        correlation_id text NOT NULL,
        causation_id text NULL,
        tenant_id uuid NULL,
        actor_ref text NOT NULL,
        producer text NOT NULL,
        payload jsonb NOT NULL,
        payload_hash text NOT NULL,
        publish_status text NOT NULL CHECK (publish_status IN ('PENDING', 'LEASED', 'PUBLISHED', 'FAILED')),
        publish_attempts integer NOT NULL DEFAULT 0 CHECK (publish_attempts >= 0),
        next_attempt_at timestamptz NOT NULL,
        lease_owner text NULL,
        lease_expires_at timestamptz NULL,
        published_at timestamptz NULL,
        last_error text NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX outbox_event_publish_idx
      ON platform.outbox_event (publish_status, next_attempt_at)
    `);
    await queryRunner.query(`
      CREATE INDEX outbox_event_aggregate_idx
      ON platform.outbox_event (aggregate_type, aggregate_id, aggregate_version)
    `);

    await queryRunner.query(`
      CREATE TABLE platform.idempotency_record (
        idempotency_id uuid PRIMARY KEY,
        principal text NOT NULL,
        operation text NOT NULL,
        scope text NOT NULL,
        idempotency_key text NOT NULL CHECK (char_length(idempotency_key) <= 64),
        request_hash text NOT NULL,
        processing_state text NOT NULL CHECK (processing_state IN ('IN_PROGRESS', 'SUCCEEDED', 'FAILED_FINAL', 'UNKNOWN')),
        response_status integer NULL,
        resource_ref text NULL,
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT idempotency_record_scope_uidx UNIQUE (principal, operation, scope, idempotency_key)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX idempotency_record_expiry_idx
      ON platform.idempotency_record (processing_state, expires_at)
    `);

    await queryRunner.query(`
      CREATE TABLE platform.feature_flag (
        flag_id uuid PRIMARY KEY,
        flag_key text NOT NULL UNIQUE,
        enabled boolean NOT NULL DEFAULT false,
        version bigint NOT NULL DEFAULT 1 CHECK (version >= 1),
        owner text NOT NULL,
        reason text NOT NULL,
        approval_evidence_ref text NULL,
        effective_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT feature_flag_live_disabled CHECK (
          flag_key NOT IN (
            'COMMERCE_LIVE_ENABLED',
            'PAYMENTS_LIVE_ENABLED',
            'INVOICES_LIVE_ENABLED',
            'REFUNDS_LIVE_ENABLED',
            'PAYOUTS_LIVE_ENABLED',
            'OBD_LIVE_ENABLED',
            'AGORA_LIVE_ENABLED'
          )
          OR enabled = false
          OR approval_evidence_ref IS NOT NULL
        )
      )
    `);

    await queryRunner.query(`
      CREATE TABLE platform.operation_job (
        job_id uuid PRIMARY KEY,
        job_type text NOT NULL,
        status text NOT NULL CHECK (status IN ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED')),
        payload jsonb NOT NULL,
        attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
        next_attempt_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE INDEX operation_job_status_idx
      ON platform.operation_job (status, next_attempt_at)
    `);

    await queryRunner.query(`
      CREATE TABLE audit.audit_event (
        audit_event_id uuid PRIMARY KEY,
        event_type text NOT NULL,
        actor_id text NOT NULL,
        actor_role text NOT NULL,
        action text NOT NULL,
        target_type text NOT NULL,
        target_id text NOT NULL,
        tenant_id uuid NULL,
        purpose_code text NOT NULL,
        reason_code text NOT NULL,
        before_ref text NULL,
        after_ref text NULL,
        disclosed_field_names jsonb NOT NULL DEFAULT '[]'::jsonb,
        source_ip_hash text NULL,
        device_ref text NULL,
        occurred_at timestamptz NOT NULL,
        request_id text NOT NULL,
        correlation_id text NOT NULL,
        trace_id text NULL,
        outcome text NOT NULL,
        previous_hash text NULL,
        event_hash text NOT NULL,
        manifest_id uuid NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX audit_event_target_idx
      ON audit.audit_event (target_type, target_id, occurred_at)
    `);
    await queryRunner.query(`
      CREATE INDEX audit_event_correlation_idx
      ON audit.audit_event (correlation_id)
    `);
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION audit.reject_audit_event_mutation()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        RAISE EXCEPTION 'audit.audit_event is append-only';
      END;
      $$
    `);
    await queryRunner.query(`
      CREATE TRIGGER audit_event_append_only
      BEFORE UPDATE OR DELETE ON audit.audit_event
      FOR EACH ROW
      EXECUTE FUNCTION audit.reject_audit_event_mutation()
    `);

    for (const table of [
      'platform.outbox_event',
      'platform.idempotency_record',
      'platform.feature_flag',
      'platform.operation_job',
      'audit.audit_event',
    ]) {
      await queryRunner.query(`ALTER TABLE ${table} OWNER TO sabkuch_migrator`);
    }

    await queryRunner.query(`GRANT USAGE ON SCHEMA platform, audit TO sabkuch_api, sabkuch_worker`);
    await queryRunner.query(
      `GRANT SELECT, INSERT, UPDATE ON TABLE platform.outbox_event, platform.idempotency_record, platform.operation_job TO sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `GRANT SELECT ON TABLE platform.feature_flag TO sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `GRANT SELECT, INSERT ON TABLE audit.audit_event TO sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `REVOKE UPDATE, DELETE ON TABLE audit.audit_event FROM sabkuch_api, sabkuch_worker`,
    );

    for (const [index, flagKey] of LIVE_FLAGS.entries()) {
      const flagId = `01900000-0000-7000-8000-0000000001${String(index + 10).padStart(2, '0')}`;
      await queryRunner.query(
        `
          INSERT INTO platform.feature_flag (
            flag_id, flag_key, enabled, version, owner, reason, approval_evidence_ref, effective_at
          ) VALUES ($1, $2, false, 1, 'platform', 'Fail-closed until LLD decision and provider gates are evidenced', NULL, now())
          ON CONFLICT (flag_key) DO NOTHING
        `,
        [flagId, flagKey],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TRIGGER IF EXISTS audit_event_append_only ON audit.audit_event`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS audit.reject_audit_event_mutation()`);
    await queryRunner.query(`DROP TABLE IF EXISTS audit.audit_event`);
    await queryRunner.query(`DROP TABLE IF EXISTS platform.operation_job`);
    await queryRunner.query(`DROP TABLE IF EXISTS platform.feature_flag`);
    await queryRunner.query(`DROP TABLE IF EXISTS platform.idempotency_record`);
    await queryRunner.query(`DROP TABLE IF EXISTS platform.outbox_event`);
  }
}
