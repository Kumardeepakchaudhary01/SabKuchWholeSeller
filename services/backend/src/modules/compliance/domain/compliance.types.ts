export type VerificationCaseState =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CORRECTION_REQUESTED'
  | 'BLOCKED';

export type ReviewDecision = 'START_REVIEW' | 'APPROVE' | 'REJECT' | 'REQUEST_CORRECTION' | 'BLOCK';

export interface VerificationCaseRecord {
  caseId: string;
  sellerId: string;
  userId: string;
  caseState: VerificationCaseState;
  ruleVersion: string;
  assignedReviewerId: string | null;
  sellerVisibleMessage: string | null;
  internalNote: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface VerificationDocumentRecord {
  verificationDocumentId: string;
  caseId: string;
  documentId: string;
  sellerId: string;
  userId: string;
  documentType: string;
  reviewState: 'ATTACHED' | 'ACCEPTED' | 'REJECTED' | 'CORRECTION_REQUESTED';
  createdAt: Date;
}

export interface ComplianceDecisionRecord {
  decisionId: string;
  caseId: string;
  sellerId: string;
  userId: string;
  actorUserId: string;
  decision: ReviewDecision;
  reasonCode: string;
  sellerVisibleMessage: string | null;
  occurredAt: Date;
}

export interface VerificationCaseRepository {
  insert(record: VerificationCaseRecord): Promise<void>;
  findOpenBySellerId(sellerId: string): Promise<VerificationCaseRecord | null>;
  findLatestBySellerId(sellerId: string): Promise<VerificationCaseRecord | null>;
  update(record: VerificationCaseRecord): Promise<void>;
  attachDocument(record: VerificationDocumentRecord): Promise<void>;
  listDocuments(caseId: string): Promise<VerificationDocumentRecord[]>;
  appendDecision(record: ComplianceDecisionRecord): Promise<void>;
}

export const VERIFICATION_CASE_REPOSITORY = Symbol('VERIFICATION_CASE_REPOSITORY');
