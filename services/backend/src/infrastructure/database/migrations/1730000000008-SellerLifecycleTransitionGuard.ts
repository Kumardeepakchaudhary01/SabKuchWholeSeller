import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SellerLifecycleTransitionGuard1730000000008 implements MigrationInterface {
  name = 'SellerLifecycleTransitionGuard1730000000008';

  public async up(queryRunner: QueryRunner): Promise<void> {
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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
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
  }
}
