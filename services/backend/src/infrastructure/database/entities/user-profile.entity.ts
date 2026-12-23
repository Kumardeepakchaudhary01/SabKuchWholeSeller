import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'identity', name: 'user_profile' })
export class UserProfileEntity {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'cognito_sub', type: 'text', unique: true })
  cognitoSub!: string;

  @Column({ name: 'identity_kind', type: 'text' })
  identityKind!: string;

  @Column({ type: 'text' })
  status!: string;

  @Column({ name: 'role_version', type: 'int' })
  roleVersion!: number;

  @Column({ type: 'int' })
  version!: number;

  @Column({ name: 'last_authenticated_at', type: 'timestamptz', nullable: true })
  lastAuthenticatedAt!: Date | null;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
