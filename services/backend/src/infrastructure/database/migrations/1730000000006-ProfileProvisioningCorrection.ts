import type { MigrationInterface, QueryRunner } from 'typeorm';

const SELLER_LIFECYCLE_STATES = `
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'CORRECTION_REQUESTED',
  'SUSPENDED',
  'BLOCKED',
  'REVERIFICATION_REQUIRED'
`;

export class ProfileProvisioningCorrection1730000000006 implements MigrationInterface {
  name = 'ProfileProvisioningCorrection1730000000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `REVOKE ALL ON TABLE buyer.buyer_profile, seller.seller_profile, seller.seller_status_history FROM sabkuch_worker`,
    );
    await queryRunner.query(`REVOKE UPDATE ON TABLE buyer.buyer_profile FROM sabkuch_api`);
    await queryRunner.query(
      `GRANT UPDATE (display_name, version, updated_at) ON TABLE buyer.buyer_profile TO sabkuch_api`,
    );
    await queryRunner.query(`REVOKE UPDATE ON TABLE seller.seller_profile FROM sabkuch_api`);
    await queryRunner.query(
      `GRANT UPDATE (display_name, entity_type, version, updated_at) ON TABLE seller.seller_profile TO sabkuch_api`,
    );
    await queryRunner.query(`
      ALTER TABLE seller.seller_status_history
      ADD CONSTRAINT seller_status_history_new_state_chk
      CHECK (new_state IN (${SELLER_LIFECYCLE_STATES}))
    `);
    await queryRunner.query(`
      ALTER TABLE seller.seller_status_history
      ADD CONSTRAINT seller_status_history_prior_state_chk
      CHECK (prior_state IS NULL OR prior_state IN (${SELLER_LIFECYCLE_STATES}))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE seller.seller_status_history DROP CONSTRAINT IF EXISTS seller_status_history_prior_state_chk`,
    );
    await queryRunner.query(
      `ALTER TABLE seller.seller_status_history DROP CONSTRAINT IF EXISTS seller_status_history_new_state_chk`,
    );
    await queryRunner.query(
      `REVOKE UPDATE (display_name, entity_type, version, updated_at) ON TABLE seller.seller_profile FROM sabkuch_api`,
    );
    await queryRunner.query(`GRANT UPDATE ON TABLE seller.seller_profile TO sabkuch_api`);
    await queryRunner.query(
      `REVOKE UPDATE (display_name, version, updated_at) ON TABLE buyer.buyer_profile FROM sabkuch_api`,
    );
    await queryRunner.query(`GRANT UPDATE ON TABLE buyer.buyer_profile TO sabkuch_api`);
    await queryRunner.query(
      `GRANT SELECT ON TABLE buyer.buyer_profile, seller.seller_profile, seller.seller_status_history TO sabkuch_worker`,
    );
  }
}
