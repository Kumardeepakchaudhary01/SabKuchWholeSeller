import type { MigrationInterface, QueryRunner } from 'typeorm';

export class DocumentEvidenceSupersession1730000000009 implements MigrationInterface {
  name = 'DocumentEvidenceSupersession1730000000009';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE document.upload_session
      ADD COLUMN replaces_document_id uuid NULL
    `);
    await queryRunner.query(`
      ALTER TABLE document.document_object
      ADD COLUMN evidence_state text NOT NULL DEFAULT 'INACTIVE',
      ADD COLUMN replaces_document_id uuid NULL,
      ADD COLUMN superseded_by_document_id uuid NULL
    `);
    await queryRunner.query(`
      ALTER TABLE document.document_object
      ADD CONSTRAINT document_object_evidence_chk
      CHECK (evidence_state IN ('INACTIVE', 'ACTIVE', 'SUPERSEDED'))
    `);
    await queryRunner.query(`
      ALTER TABLE document.upload_session
      ADD CONSTRAINT upload_session_replaces_fk
      FOREIGN KEY (replaces_document_id) REFERENCES document.document_object (document_id)
    `);
    await queryRunner.query(`
      ALTER TABLE document.document_object
      ADD CONSTRAINT document_object_replaces_fk
      FOREIGN KEY (replaces_document_id) REFERENCES document.document_object (document_id)
    `);
    await queryRunner.query(`
      ALTER TABLE document.document_object
      ADD CONSTRAINT document_object_superseded_by_fk
      FOREIGN KEY (superseded_by_document_id) REFERENCES document.document_object (document_id)
    `);

    // FORCE RLS hides rows from the table owner. Lift it only for this backfill.
    await queryRunner.query(`ALTER TABLE document.document_object NO FORCE ROW LEVEL SECURITY`);
    await queryRunner.query(`
      UPDATE document.document_object
      SET evidence_state = 'ACTIVE'
      WHERE scan_state = 'CLEAN' AND storage_state = 'CLEAN'
    `);
    await queryRunner.query(`
      UPDATE document.document_object AS older
      SET evidence_state = 'SUPERSEDED',
          superseded_by_document_id = newer.document_id
      FROM document.document_object AS newer
      WHERE older.seller_id = newer.seller_id
        AND older.document_type = newer.document_type
        AND older.evidence_state = 'ACTIVE'
        AND newer.evidence_state = 'ACTIVE'
        AND older.document_id <> newer.document_id
        AND (
          older.created_at < newer.created_at
          OR (older.created_at = newer.created_at AND older.document_id < newer.document_id)
        )
    `);
    await queryRunner.query(`ALTER TABLE document.document_object FORCE ROW LEVEL SECURITY`);

    await queryRunner.query(`
      ALTER TABLE document.document_object
      ADD CONSTRAINT document_object_active_clean_chk
      CHECK (
        evidence_state <> 'ACTIVE'
        OR (scan_state = 'CLEAN' AND storage_state = 'CLEAN' AND clean_object_key IS NOT NULL)
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX document_object_active_category_unique
      ON document.document_object (seller_id, document_type)
      WHERE evidence_state = 'ACTIVE'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS document.document_object_active_category_unique`);
    await queryRunner.query(`
      ALTER TABLE document.document_object
      DROP CONSTRAINT IF EXISTS document_object_active_clean_chk,
      DROP CONSTRAINT IF EXISTS document_object_superseded_by_fk,
      DROP CONSTRAINT IF EXISTS document_object_replaces_fk,
      DROP CONSTRAINT IF EXISTS document_object_evidence_chk
    `);
    await queryRunner.query(`
      ALTER TABLE document.upload_session
      DROP CONSTRAINT IF EXISTS upload_session_replaces_fk
    `);
    await queryRunner.query(`
      ALTER TABLE document.document_object
      DROP COLUMN IF EXISTS superseded_by_document_id,
      DROP COLUMN IF EXISTS replaces_document_id,
      DROP COLUMN IF EXISTS evidence_state
    `);
    await queryRunner.query(`
      ALTER TABLE document.upload_session
      DROP COLUMN IF EXISTS replaces_document_id
    `);
  }
}
