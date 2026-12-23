import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'identity', name: 'session_audit' })
@Index('session_audit_user_idx', ['userId', 'occurredAt'])
export class SessionAuditEntity {
  @PrimaryColumn({ name: 'session_audit_id', type: 'uuid' })
  sessionAuditId!: string;

  @Column({ name: 'session_id', type: 'uuid' })
  sessionId!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'event_type', type: 'text' })
  eventType!: string;

  @Column({ name: 'role_version', type: 'int' })
  roleVersion!: number;

  @Column({ name: 'device_ref', type: 'text', nullable: true })
  deviceRef!: string | null;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt!: Date;
}
