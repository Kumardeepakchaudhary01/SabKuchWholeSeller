import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ schema: 'buyer', name: 'buyer_profile' })
export class BuyerProfileEntity {
  @PrimaryColumn({ name: 'buyer_id', type: 'uuid' })
  buyerId!: string;

  @Column({ name: 'user_id', type: 'uuid', unique: true })
  userId!: string;

  @Column({ name: 'display_name', type: 'text', nullable: true })
  displayName!: string | null;

  @Column({ name: 'profile_status', type: 'text' })
  profileStatus!: string;

  @Column({ name: 'business_profile_complete', type: 'boolean' })
  businessProfileComplete!: boolean;

  @Column({ type: 'int' })
  version!: number;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
