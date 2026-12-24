import type { DocumentObjectRecord, DocumentType } from './document.types';

export function isApplicableEvidence(
  document: DocumentObjectRecord,
): document is DocumentObjectRecord & { cleanObjectKey: string } {
  return (
    document.evidenceState === 'ACTIVE' &&
    document.scanState === 'CLEAN' &&
    document.storageState === 'CLEAN' &&
    document.cleanObjectKey !== null
  );
}

export function categoriesMissingCleanEvidence(documents: DocumentObjectRecord[]): DocumentType[] {
  const categories = [...new Set(documents.map((document) => document.documentType))];
  return categories.filter(
    (documentType) =>
      documents.filter(
        (document) => document.documentType === documentType && isApplicableEvidence(document),
      ).length !== 1,
  );
}

export function applicableEvidence(documents: DocumentObjectRecord[]): DocumentObjectRecord[] {
  return documents.filter(isApplicableEvidence);
}
