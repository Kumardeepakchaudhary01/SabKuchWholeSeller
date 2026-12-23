import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'identity', name: 'role_grant' })
@Index('role_grant_user_status_idx', ['userId', 'status'])
export class RoleGrantEntity {
  @PrimaryColumn({ name: 'role_grant_id', type: 'uuid' })
  roleGrantId!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'role_code', type: 'text' })
  roleCode!: string;

  @Column({ name: 'scope_type', type: 'text' })
  scopeType!: string;

  @Column({ name: 'scope_id', type: 'uuid', nullable: true })
  scopeId!: string | null;

  @Column({ type: 'text' })
  status!: string;

  @Column({ name: 'seller_access_status', type: 'text', nullable: true })
  sellerAccessStatus!: string | null;

  @Column({ name: 'granted_by', type: 'text' })
  grantedBy!: string;

  @Column({ name: 'granted_at', type: 'timestamptz' })
  grantedAt!: Date;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  revokedAt!: Date | null;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;

  @Column({ type: 'int' })
  version!: number;
}
