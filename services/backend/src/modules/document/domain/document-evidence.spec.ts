import { applicableEvidence, categoriesMissingCleanEvidence } from './document-evidence';
import type { DocumentObjectRecord } from './document.types';

function document(
  overrides: Partial<DocumentObjectRecord> &
    Pick<DocumentObjectRecord, 'documentId' | 'documentType'>,
): DocumentObjectRecord {
  return {
    uploadId: 'upload-1',
    sellerId: 'seller-1',
    userId: 'user-1',
    quarantineObjectKey: 'quarantine',
    cleanObjectKey: 'clean',
    checksumSha256: 'a'.repeat(64),
    mimeType: 'application/pdf',
    sizeBytes: 12,
    scanState: 'CLEAN',
    storageState: 'CLEAN',
    evidenceState: 'ACTIVE',
    replacesDocumentId: null,
    supersededByDocumentId: null,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('document evidence selection', () => {
  it('treats only ACTIVE CLEAN documents as applicable evidence', () => {
    const failed = document({
      documentId: 'failed',
      documentType: 'GST_CERTIFICATE',
      scanState: 'REJECTED',
      storageState: 'REJECTED',
      evidenceState: 'SUPERSEDED',
      cleanObjectKey: null,
    });
    const replacement = document({
      documentId: 'clean',
      documentType: 'GST_CERTIFICATE',
      replacesDocumentId: 'failed',
    });

    expect(applicableEvidence([failed, replacement]).map((item) => item.documentId)).toEqual([
      'clean',
    ]);
    expect(categoriesMissingCleanEvidence([failed, replacement])).toEqual([]);
  });

  it('blocks submission when a category has history but no CLEAN replacement', () => {
    const failed = document({
      documentId: 'failed',
      documentType: 'PAN_CARD',
      scanState: 'FAILED',
      storageState: 'REJECTED',
      evidenceState: 'INACTIVE',
      cleanObjectKey: null,
    });

    expect(categoriesMissingCleanEvidence([failed])).toEqual(['PAN_CARD']);
  });
});
