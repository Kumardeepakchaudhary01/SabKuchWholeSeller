export type DocumentType =
  | 'GST_CERTIFICATE'
  | 'PAN_CARD'
  | 'FSSAI_CERTIFICATE'
  | 'BANK_PROOF'
  | 'BUSINESS_PROOF'
  | 'ADDRESS_PROOF'
  | 'OTHER';

export type UploadSessionStatus = 'CREATED' | 'COMPLETED' | 'EXPIRED' | 'REJECTED';
export type ScanState = 'PENDING' | 'SCANNING' | 'CLEAN' | 'REJECTED' | 'FAILED';
export type StorageState = 'QUARANTINED' | 'CLEAN' | 'REJECTED';
export type EvidenceState = 'INACTIVE' | 'ACTIVE' | 'SUPERSEDED';

export interface UploadSessionRecord {
  uploadId: string;
  sellerId: string;
  userId: string;
  documentType: DocumentType;
  objectKey: string;
  declaredMime: string;
  declaredSizeBytes: number;
  declaredChecksumSha256: string;
  originalFilename: string;
  replacesDocumentId: string | null;
  status: UploadSessionStatus;
  expiresAt: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DocumentObjectRecord {
  documentId: string;
  uploadId: string;
  sellerId: string;
  userId: string;
  documentType: DocumentType;
  quarantineObjectKey: string;
  cleanObjectKey: string | null;
  checksumSha256: string;
  mimeType: string;
  sizeBytes: number;
  scanState: ScanState;
  storageState: StorageState;
  evidenceState: EvidenceState;
  replacesDocumentId: string | null;
  supersededByDocumentId: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface UploadSessionRepository {
  insert(session: UploadSessionRecord): Promise<void>;
  findById(uploadId: string): Promise<UploadSessionRecord | null>;
  update(session: UploadSessionRecord): Promise<void>;
}

export interface DocumentObjectRepository {
  insert(document: DocumentObjectRecord): Promise<void>;
  findById(documentId: string): Promise<DocumentObjectRecord | null>;
  findByUploadId(uploadId: string): Promise<DocumentObjectRecord | null>;
  listBySellerId(sellerId: string): Promise<DocumentObjectRecord[]>;
  findActiveBySellerAndType(
    sellerId: string,
    documentType: DocumentType,
  ): Promise<DocumentObjectRecord | null>;
  lockCategory(sellerId: string, documentType: DocumentType): Promise<DocumentObjectRecord[]>;
  update(document: DocumentObjectRecord): Promise<void>;
}

export const UPLOAD_SESSION_REPOSITORY = Symbol('UPLOAD_SESSION_REPOSITORY');
export const DOCUMENT_OBJECT_REPOSITORY = Symbol('DOCUMENT_OBJECT_REPOSITORY');
