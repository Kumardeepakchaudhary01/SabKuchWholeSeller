export type BuyerProfileStatus = 'INCOMPLETE' | 'ACTIVE' | 'SUSPENDED';

export interface BuyerProfileRecord {
  buyerId: string;
  userId: string;
  displayName: string | null;
  profileStatus: BuyerProfileStatus;
  businessProfileComplete: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BuyerProfileRepository {
  findByUserId(userId: string): Promise<BuyerProfileRecord | null>;
  insert(profile: BuyerProfileRecord): Promise<void>;
  insertIfAbsent(profile: BuyerProfileRecord): Promise<boolean>;
  update(profile: BuyerProfileRecord): Promise<void>;
}

export const BUYER_PROFILE_REPOSITORY = Symbol('BUYER_PROFILE_REPOSITORY');
