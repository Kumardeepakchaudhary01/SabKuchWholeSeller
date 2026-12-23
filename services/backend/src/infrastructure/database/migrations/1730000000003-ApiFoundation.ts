import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ApiFoundation1730000000003 implements MigrationInterface {
  name = 'ApiFoundation1730000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE platform.idempotency_record
        ADD COLUMN correlation_id text NULL,
        ADD COLUMN response_body jsonb NULL
    `);

    await queryRunner.query(`
      CREATE TABLE platform.consumer_inbox (
        consumer_name text NOT NULL,
        event_id uuid NOT NULL,
        payload_hash text NOT NULL,
        processed_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (consumer_name, event_id)
      )
    `);

    await queryRunner.query(`ALTER TABLE platform.consumer_inbox OWNER TO sabkuch_migrator`);
    await queryRunner.query(
      `GRANT SELECT, INSERT ON TABLE platform.consumer_inbox TO sabkuch_api, sabkuch_worker`,
    );
    await queryRunner.query(
      `REVOKE UPDATE, DELETE ON TABLE platform.consumer_inbox FROM sabkuch_api, sabkuch_worker`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS platform.consumer_inbox`);
    await queryRunner.query(`
      ALTER TABLE platform.idempotency_record
        DROP COLUMN IF EXISTS response_body,
        DROP COLUMN IF EXISTS correlation_id
    `);
  }
}
