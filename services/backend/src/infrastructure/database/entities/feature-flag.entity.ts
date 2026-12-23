import { Column, Entity, PrimaryColumn } from 'typeorm';

import { bigintTransformer } from '../bigint.transformer';

@Entity({ schema: 'platform', name: 'feature_flag' })
export class FeatureFlagEntity {
  @PrimaryColumn({ name: 'flag_id', type: 'uuid' })
  flagId!: string;

  @Column({ name: 'flag_key', type: 'text', unique: true })
  flagKey!: string;

  @Column({ type: 'boolean' })
  enabled!: boolean;

  @Column({ type: 'bigint', transformer: bigintTransformer })
  version!: bigint;

  @Column({ type: 'text' })
  owner!: string;

  @Column({ type: 'text' })
  reason!: string;

  @Column({ name: 'approval_evidence_ref', type: 'text', nullable: true })
  approvalEvidenceRef!: string | null;

  @Column({ name: 'effective_at', type: 'timestamptz' })
  effectiveAt!: Date;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
