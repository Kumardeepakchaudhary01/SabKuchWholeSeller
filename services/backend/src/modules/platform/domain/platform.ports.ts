export interface FeatureFlagRecord {
  flagId: string;
  flagKey: string;
  enabled: boolean;
  version: bigint;
  owner: string;
  reason: string;
  approvalEvidenceRef: string | null;
  effectiveAt: Date;
}

export interface FeatureFlagRepository {
  findByKey(flagKey: string): Promise<FeatureFlagRecord | null>;
  listAll(): Promise<FeatureFlagRecord[]>;
}

export interface OutboxEventRecord {
  eventId: string;
  eventType: string;
  schemaVersion: number;
  occurredAt: Date;
  recordedAt: Date;
  aggregateType: string;
  aggregateId: string;
  aggregateVersion: bigint;
  correlationId: string;
  causationId: string | null;
  tenantId: string | null;
  actorRef: string;
  producer: string;
  payload: Record<string, unknown>;
  payloadHash: string;
}

export interface ClaimedOutboxEvent extends OutboxEventRecord {
  publishAttempts: number;
}

export interface OutboxRepository {
  insert(event: OutboxEventRecord): Promise<void>;
  findById(eventId: string): Promise<OutboxEventRecord | null>;
  claimBatch(
    owner: string,
    limit: number,
    leaseMs: number,
    now: Date,
  ): Promise<ClaimedOutboxEvent[]>;
  markPublished(eventId: string, publishedAt: Date): Promise<void>;
  markFailed(input: {
    eventId: string;
    attempts: number;
    nextAttemptAt: Date;
    lastError: string;
  }): Promise<void>;
}

export type IdempotencyProcessingState = 'IN_PROGRESS' | 'SUCCEEDED' | 'FAILED_FINAL' | 'UNKNOWN';

export interface IdempotencyRecord {
  idempotencyId: string;
  principal: string;
  operation: string;
  scope: string;
  idempotencyKey: string;
  requestHash: string;
  processingState: IdempotencyProcessingState;
  responseStatus: number | null;
  resourceRef: string | null;
  correlationId: string | null;
  responseBody: Record<string, unknown> | null;
  expiresAt: Date;
}

export interface IdempotencyRepository {
  insert(record: IdempotencyRecord): Promise<void>;
  tryInsert(record: IdempotencyRecord): Promise<boolean>;
  findByScope(
    principal: string,
    operation: string,
    scope: string,
    idempotencyKey: string,
  ): Promise<IdempotencyRecord | null>;
  complete(input: {
    principal: string;
    operation: string;
    scope: string;
    idempotencyKey: string;
    processingState: Exclude<IdempotencyProcessingState, 'IN_PROGRESS'>;
    responseStatus: number;
    resourceRef: string | null;
    responseBody: Record<string, unknown> | null;
  }): Promise<void>;
}

export interface AuditEventRecord {
  auditEventId: string;
  eventType: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  tenantId: string | null;
  purposeCode: string;
  reasonCode: string;
  beforeRef: string | null;
  afterRef: string | null;
  disclosedFieldNames: string[];
  sourceIpHash: string | null;
  deviceRef: string | null;
  occurredAt: Date;
  requestId: string;
  correlationId: string;
  traceId: string | null;
  outcome: string;
  previousHash: string | null;
  eventHash: string;
}

export interface AuditEventRepository {
  append(event: AuditEventRecord): Promise<void>;
  findLatestHash(): Promise<string | null>;
}

export interface ConsumerInboxRepository {
  tryRecord(consumerName: string, eventId: string, payloadHash: string): Promise<boolean>;
}
