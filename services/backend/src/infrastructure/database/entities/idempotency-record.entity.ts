import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'platform', name: 'idempotency_record' })
@Index('idempotency_record_scope_uidx', ['principal', 'operation', 'scope', 'idempotencyKey'], {
  unique: true,
})
@Index('idempotency_record_expiry_idx', ['processingState', 'expiresAt'])
export class IdempotencyRecordEntity {
  @PrimaryColumn({ name: 'idempotency_id', type: 'uuid' })
  idempotencyId!: string;

  @Column({ type: 'text' })
  principal!: string;

  @Column({ type: 'text' })
  operation!: string;

  @Column({ type: 'text' })
  scope!: string;

  @Column({ name: 'idempotency_key', type: 'text' })
  idempotencyKey!: string;

  @Column({ name: 'request_hash', type: 'text' })
  requestHash!: string;

  @Column({ name: 'processing_state', type: 'text' })
  processingState!: string;

  @Column({ name: 'response_status', type: 'integer', nullable: true })
  responseStatus!: number | null;

  @Column({ name: 'resource_ref', type: 'text', nullable: true })
  resourceRef!: string | null;

  @Column({ name: 'correlation_id', type: 'text', nullable: true })
  correlationId!: string | null;

  @Column({ name: 'response_body', type: 'jsonb', nullable: true })
  responseBody!: Record<string, unknown> | null;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
