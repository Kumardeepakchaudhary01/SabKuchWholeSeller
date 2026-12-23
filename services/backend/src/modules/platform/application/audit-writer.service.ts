import { createHash } from 'node:crypto';

import { canonicalJson, createUuidV7 } from '@sabkuch/domain-kernel';
import { redactRecord } from '@sabkuch/observability';

import type { UnitOfWork } from '../../../infrastructure/database/unit-of-work';
import type { AuditEventRepository } from '../domain/platform.ports';

const FORBIDDEN_AUDIT_KEYS =
  /(otp|password|passwd|secret|token|authorization|pan|cvv|bank|accountnumber|account_number|kyc)/i;

export interface AuditWriteIntent {
  eventType: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  tenantId?: string | null;
  purposeCode: string;
  reasonCode: string;
  beforeRef?: string | null;
  afterRef?: string | null;
  disclosedFieldNames?: string[];
  sourceIpHash?: string | null;
  deviceRef?: string | null;
  requestId: string;
  correlationId: string;
  traceId?: string | null;
  outcome: string;
  metadata?: Record<string, unknown>;
}

export class AuditWriter {
  constructor(
    private readonly auditEvents: AuditEventRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async append(intent: AuditWriteIntent): Promise<string> {
    assertSafeAuditIntent(intent);
    const write = async (): Promise<string> => {
      const previousHash = await this.auditEvents.findLatestHash();
      const occurredAt = new Date();
      const auditEventId = createUuidV7(occurredAt.getTime());
      const redactedMetadata = intent.metadata ? redactRecord(intent.metadata) : {};
      const eventHash = createHash('sha256')
        .update(
          canonicalJson({
            auditEventId,
            eventType: intent.eventType,
            actorId: intent.actorId,
            action: intent.action,
            targetType: intent.targetType,
            targetId: intent.targetId,
            occurredAt: occurredAt.toISOString(),
            previousHash,
            metadata: redactedMetadata,
          }),
        )
        .digest('hex');

      await this.auditEvents.append({
        auditEventId,
        eventType: intent.eventType,
        actorId: intent.actorId,
        actorRole: intent.actorRole,
        action: intent.action,
        targetType: intent.targetType,
        targetId: intent.targetId,
        tenantId: intent.tenantId ?? null,
        purposeCode: intent.purposeCode,
        reasonCode: intent.reasonCode,
        beforeRef: intent.beforeRef ?? null,
        afterRef: intent.afterRef ?? null,
        disclosedFieldNames: intent.disclosedFieldNames ?? [],
        sourceIpHash: intent.sourceIpHash ?? null,
        deviceRef: intent.deviceRef ?? null,
        occurredAt,
        requestId: intent.requestId,
        correlationId: intent.correlationId,
        traceId: intent.traceId ?? null,
        outcome: intent.outcome,
        previousHash,
        eventHash,
      });
      return auditEventId;
    };

    if (this.unitOfWork.isInTransaction()) {
      return write();
    }
    return this.unitOfWork.runInTransaction(write);
  }
}

function assertSafeAuditIntent(intent: AuditWriteIntent): void {
  const candidates = [intent.beforeRef, intent.afterRef, intent.reasonCode, intent.purposeCode];
  for (const value of candidates) {
    if (value && FORBIDDEN_AUDIT_KEYS.test(value)) {
      throw new Error('Audit writer rejected a sensitive payload.');
    }
  }
  if (intent.metadata) {
    for (const key of Object.keys(intent.metadata)) {
      if (FORBIDDEN_AUDIT_KEYS.test(key)) {
        throw new Error('Audit writer rejected a sensitive payload.');
      }
    }
  }
}
