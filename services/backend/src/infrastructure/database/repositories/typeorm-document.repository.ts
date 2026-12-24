import { Injectable } from '@nestjs/common';

import type {
  DocumentObjectRecord,
  DocumentObjectRepository,
  DocumentType,
  EvidenceState,
  ScanState,
  StorageState,
  UploadSessionRecord,
  UploadSessionRepository,
  UploadSessionStatus,
} from '../../../modules/document/domain/document.types';
import { returningRows } from '../sql-result';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

@Injectable()
export class TypeOrmUploadSessionRepository implements UploadSessionRepository {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async insert(session: UploadSessionRecord): Promise<void> {
    await this.query(
      `INSERT INTO document.upload_session (
         upload_id, seller_id, user_id, document_type, object_key, declared_mime,
         declared_size_bytes, declared_checksum_sha256, original_filename, replaces_document_id,
         status, expires_at, version, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        session.uploadId,
        session.sellerId,
        session.userId,
        session.documentType,
        session.objectKey,
        session.declaredMime,
        session.declaredSizeBytes,
        session.declaredChecksumSha256,
        session.originalFilename,
        session.replacesDocumentId,
        session.status,
        session.expiresAt,
        session.version,
        session.createdAt,
        session.updatedAt,
      ],
    );
  }

  async findById(uploadId: string): Promise<UploadSessionRecord | null> {
    const rows = (await this.query(`SELECT * FROM document.upload_session WHERE upload_id = $1`, [
      uploadId,
    ])) as UploadSessionRow[];
    return rows[0] ? mapSession(rows[0]) : null;
  }

  async update(session: UploadSessionRecord): Promise<void> {
    const rows = returningRows(
      await this.query(
        `UPDATE document.upload_session
         SET status = $2, version = $3, updated_at = $4
         WHERE upload_id = $1 AND version = $5
         RETURNING upload_id`,
        [session.uploadId, session.status, session.version, session.updatedAt, session.version - 1],
      ),
    ) as Array<{ upload_id: string }>;
    if (rows.length !== 1) {
      throw new Error('UPLOAD_SESSION_VERSION_CONFLICT');
    }
  }

  private async query(sql: string, params: unknown[] = []): Promise<unknown> {
    const runner = this.unitOfWork.getQueryRunner();
    if (!runner) {
      throw new Error('Document queries require an active tenant transaction.');
    }
    return runner.query(sql, params);
  }
}

@Injectable()
export class TypeOrmDocumentObjectRepository implements DocumentObjectRepository {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async insert(document: DocumentObjectRecord): Promise<void> {
    await this.query(
      `INSERT INTO document.document_object (
         document_id, upload_id, seller_id, user_id, document_type, quarantine_object_key,
         clean_object_key, checksum_sha256, mime_type, size_bytes, scan_state, storage_state,
         evidence_state, replaces_document_id, superseded_by_document_id,
         version, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [
        document.documentId,
        document.uploadId,
        document.sellerId,
        document.userId,
        document.documentType,
        document.quarantineObjectKey,
        document.cleanObjectKey,
        document.checksumSha256,
        document.mimeType,
        document.sizeBytes,
        document.scanState,
        document.storageState,
        document.evidenceState,
        document.replacesDocumentId,
        document.supersededByDocumentId,
        document.version,
        document.createdAt,
        document.updatedAt,
      ],
    );
  }

  async findById(documentId: string): Promise<DocumentObjectRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM document.document_object WHERE document_id = $1`,
      [documentId],
    )) as DocumentRow[];
    return rows[0] ? mapDocument(rows[0]) : null;
  }

  async findByUploadId(uploadId: string): Promise<DocumentObjectRecord | null> {
    const rows = (await this.query(`SELECT * FROM document.document_object WHERE upload_id = $1`, [
      uploadId,
    ])) as DocumentRow[];
    return rows[0] ? mapDocument(rows[0]) : null;
  }

  async listBySellerId(sellerId: string): Promise<DocumentObjectRecord[]> {
    const rows = (await this.query(
      `SELECT * FROM document.document_object WHERE seller_id = $1 ORDER BY created_at`,
      [sellerId],
    )) as DocumentRow[];
    return rows.map(mapDocument);
  }

  async findActiveBySellerAndType(
    sellerId: string,
    documentType: DocumentType,
  ): Promise<DocumentObjectRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM document.document_object
       WHERE seller_id = $1 AND document_type = $2 AND evidence_state = 'ACTIVE'`,
      [sellerId, documentType],
    )) as DocumentRow[];
    return rows[0] ? mapDocument(rows[0]) : null;
  }

  async lockCategory(
    sellerId: string,
    documentType: DocumentType,
  ): Promise<DocumentObjectRecord[]> {
    const rows = (await this.query(
      `SELECT * FROM document.document_object
       WHERE seller_id = $1 AND document_type = $2
       ORDER BY created_at
       FOR UPDATE`,
      [sellerId, documentType],
    )) as DocumentRow[];
    return rows.map(mapDocument);
  }

  async update(document: DocumentObjectRecord): Promise<void> {
    const rows = returningRows(
      await this.query(
        `UPDATE document.document_object
         SET clean_object_key = $2, scan_state = $3, storage_state = $4,
             evidence_state = $5, replaces_document_id = $6, superseded_by_document_id = $7,
             version = $8, updated_at = $9
         WHERE document_id = $1 AND version = $10
         RETURNING document_id`,
        [
          document.documentId,
          document.cleanObjectKey,
          document.scanState,
          document.storageState,
          document.evidenceState,
          document.replacesDocumentId,
          document.supersededByDocumentId,
          document.version,
          document.updatedAt,
          document.version - 1,
        ],
      ),
    ) as Array<{ document_id: string }>;
    if (rows.length !== 1) {
      throw new Error('DOCUMENT_VERSION_CONFLICT');
    }
  }

  private async query(sql: string, params: unknown[] = []): Promise<unknown> {
    const runner = this.unitOfWork.getQueryRunner();
    if (!runner) {
      throw new Error('Document queries require an active tenant transaction.');
    }
    return runner.query(sql, params);
  }
}

interface UploadSessionRow {
  upload_id: string;
  seller_id: string;
  user_id: string;
  document_type: DocumentType;
  object_key: string;
  declared_mime: string;
  declared_size_bytes: number;
  declared_checksum_sha256: string;
  original_filename: string;
  replaces_document_id: string | null;
  status: UploadSessionStatus;
  expires_at: Date;
  version: number;
  created_at: Date;
  updated_at: Date;
}

interface DocumentRow {
  document_id: string;
  upload_id: string;
  seller_id: string;
  user_id: string;
  document_type: DocumentType;
  quarantine_object_key: string;
  clean_object_key: string | null;
  checksum_sha256: string;
  mime_type: string;
  size_bytes: number;
  scan_state: ScanState;
  storage_state: StorageState;
  evidence_state: EvidenceState;
  replaces_document_id: string | null;
  superseded_by_document_id: string | null;
  version: number;
  created_at: Date;
  updated_at: Date;
}

function mapSession(row: UploadSessionRow): UploadSessionRecord {
  return {
    uploadId: row.upload_id,
    sellerId: row.seller_id,
    userId: row.user_id,
    documentType: row.document_type,
    objectKey: row.object_key,
    declaredMime: row.declared_mime,
    declaredSizeBytes: Number(row.declared_size_bytes),
    declaredChecksumSha256: row.declared_checksum_sha256,
    originalFilename: row.original_filename,
    replacesDocumentId: row.replaces_document_id,
    status: row.status,
    expiresAt: row.expires_at,
    version: Number(row.version),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDocument(row: DocumentRow): DocumentObjectRecord {
  return {
    documentId: row.document_id,
    uploadId: row.upload_id,
    sellerId: row.seller_id,
    userId: row.user_id,
    documentType: row.document_type,
    quarantineObjectKey: row.quarantine_object_key,
    cleanObjectKey: row.clean_object_key,
    checksumSha256: row.checksum_sha256,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    scanState: row.scan_state,
    storageState: row.storage_state,
    evidenceState: row.evidence_state,
    replacesDocumentId: row.replaces_document_id,
    supersededByDocumentId: row.superseded_by_document_id,
    version: Number(row.version),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
