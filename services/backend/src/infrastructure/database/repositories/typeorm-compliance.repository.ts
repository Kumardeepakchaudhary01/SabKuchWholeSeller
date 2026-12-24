import { Injectable } from '@nestjs/common';

import type {
  ComplianceDecisionRecord,
  VerificationCaseRecord,
  VerificationCaseRepository,
  VerificationCaseState,
  VerificationDocumentRecord,
} from '../../../modules/compliance/domain/compliance.types';
import { returningRows } from '../sql-result';
import { TypeOrmUnitOfWork } from '../typeorm-unit-of-work';

@Injectable()
export class TypeOrmVerificationCaseRepository implements VerificationCaseRepository {
  constructor(private readonly unitOfWork: TypeOrmUnitOfWork) {}

  async insert(record: VerificationCaseRecord): Promise<void> {
    await this.query(
      `INSERT INTO compliance.verification_case (
         case_id, seller_id, user_id, case_state, rule_version, assigned_reviewer_id,
         seller_visible_message, internal_note, version, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        record.caseId,
        record.sellerId,
        record.userId,
        record.caseState,
        record.ruleVersion,
        record.assignedReviewerId,
        record.sellerVisibleMessage,
        record.internalNote,
        record.version,
        record.createdAt,
        record.updatedAt,
      ],
    );
  }

  async findOpenBySellerId(sellerId: string): Promise<VerificationCaseRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM compliance.verification_case
       WHERE seller_id = $1
         AND case_state IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CORRECTION_REQUESTED')
       ORDER BY created_at DESC
       LIMIT 1`,
      [sellerId],
    )) as CaseRow[];
    return rows[0] ? mapCase(rows[0]) : null;
  }

  async findLatestBySellerId(sellerId: string): Promise<VerificationCaseRecord | null> {
    const rows = (await this.query(
      `SELECT * FROM compliance.verification_case
       WHERE seller_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [sellerId],
    )) as CaseRow[];
    return rows[0] ? mapCase(rows[0]) : null;
  }

  async update(record: VerificationCaseRecord): Promise<void> {
    const rows = returningRows(
      await this.query(
        `UPDATE compliance.verification_case
         SET case_state = $2, assigned_reviewer_id = $3, seller_visible_message = $4,
             internal_note = $5, version = $6, updated_at = $7
         WHERE case_id = $1 AND version = $8
         RETURNING case_id`,
        [
          record.caseId,
          record.caseState,
          record.assignedReviewerId,
          record.sellerVisibleMessage,
          record.internalNote,
          record.version,
          record.updatedAt,
          record.version - 1,
        ],
      ),
    ) as Array<{ case_id: string }>;
    if (rows.length !== 1) {
      throw new Error('CASE_VERSION_CONFLICT');
    }
  }

  async attachDocument(record: VerificationDocumentRecord): Promise<void> {
    await this.query(
      `INSERT INTO compliance.verification_document (
         verification_document_id, case_id, document_id, seller_id, user_id,
         document_type, review_state, created_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (case_id, document_id) DO NOTHING`,
      [
        record.verificationDocumentId,
        record.caseId,
        record.documentId,
        record.sellerId,
        record.userId,
        record.documentType,
        record.reviewState,
        record.createdAt,
      ],
    );
  }

  async listDocuments(caseId: string): Promise<VerificationDocumentRecord[]> {
    const rows = (await this.query(
      `SELECT * FROM compliance.verification_document WHERE case_id = $1 ORDER BY created_at`,
      [caseId],
    )) as DocumentLinkRow[];
    return rows.map((row) => ({
      verificationDocumentId: row.verification_document_id,
      caseId: row.case_id,
      documentId: row.document_id,
      sellerId: row.seller_id,
      userId: row.user_id,
      documentType: row.document_type,
      reviewState: row.review_state,
      createdAt: row.created_at,
    }));
  }

  async appendDecision(record: ComplianceDecisionRecord): Promise<void> {
    await this.query(
      `INSERT INTO compliance.compliance_decision (
         decision_id, case_id, seller_id, user_id, actor_user_id, decision,
         reason_code, seller_visible_message, occurred_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        record.decisionId,
        record.caseId,
        record.sellerId,
        record.userId,
        record.actorUserId,
        record.decision,
        record.reasonCode,
        record.sellerVisibleMessage,
        record.occurredAt,
      ],
    );
  }

  private async query(sql: string, params: unknown[] = []): Promise<unknown> {
    const runner = this.unitOfWork.getQueryRunner();
    if (!runner) {
      throw new Error('Compliance queries require an active tenant transaction.');
    }
    return runner.query(sql, params);
  }
}

interface CaseRow {
  case_id: string;
  seller_id: string;
  user_id: string;
  case_state: VerificationCaseState;
  rule_version: string;
  assigned_reviewer_id: string | null;
  seller_visible_message: string | null;
  internal_note: string | null;
  version: number;
  created_at: Date;
  updated_at: Date;
}

interface DocumentLinkRow {
  verification_document_id: string;
  case_id: string;
  document_id: string;
  seller_id: string;
  user_id: string;
  document_type: string;
  review_state: VerificationDocumentRecord['reviewState'];
  created_at: Date;
}

function mapCase(row: CaseRow): VerificationCaseRecord {
  return {
    caseId: row.case_id,
    sellerId: row.seller_id,
    userId: row.user_id,
    caseState: row.case_state,
    ruleVersion: row.rule_version,
    assignedReviewerId: row.assigned_reviewer_id,
    sellerVisibleMessage: row.seller_visible_message,
    internalNote: row.internal_note,
    version: Number(row.version),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
