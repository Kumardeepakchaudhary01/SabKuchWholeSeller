import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'audit', name: 'audit_event' })
@Index('audit_event_target_idx', ['targetType', 'targetId', 'occurredAt'])
@Index('audit_event_correlation_idx', ['correlationId'])
export class AuditEventEntity {
  @PrimaryColumn({ name: 'audit_event_id', type: 'uuid' })
  auditEventId!: string;

  @Column({ name: 'event_type', type: 'text' })
  eventType!: string;

  @Column({ name: 'actor_id', type: 'text' })
  actorId!: string;

  @Column({ name: 'actor_role', type: 'text' })
  actorRole!: string;

  @Column({ type: 'text' })
  action!: string;

  @Column({ name: 'target_type', type: 'text' })
  targetType!: string;

  @Column({ name: 'target_id', type: 'text' })
  targetId!: string;

  @Column({ name: 'tenant_id', type: 'uuid', nullable: true })
  tenantId!: string | null;

  @Column({ name: 'purpose_code', type: 'text' })
  purposeCode!: string;

  @Column({ name: 'reason_code', type: 'text' })
  reasonCode!: string;

  @Column({ name: 'before_ref', type: 'text', nullable: true })
  beforeRef!: string | null;

  @Column({ name: 'after_ref', type: 'text', nullable: true })
  afterRef!: string | null;

  @Column({ name: 'disclosed_field_names', type: 'jsonb' })
  disclosedFieldNames!: string[];

  @Column({ name: 'source_ip_hash', type: 'text', nullable: true })
  sourceIpHash!: string | null;

  @Column({ name: 'device_ref', type: 'text', nullable: true })
  deviceRef!: string | null;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt!: Date;

  @Column({ name: 'request_id', type: 'text' })
  requestId!: string;

  @Column({ name: 'correlation_id', type: 'text' })
  correlationId!: string;

  @Column({ name: 'trace_id', type: 'text', nullable: true })
  traceId!: string | null;

  @Column({ type: 'text' })
  outcome!: string;

  @Column({ name: 'previous_hash', type: 'text', nullable: true })
  previousHash!: string | null;

  @Column({ name: 'event_hash', type: 'text' })
  eventHash!: string;

  @Column({ name: 'manifest_id', type: 'uuid', nullable: true })
  manifestId!: string | null;
}
