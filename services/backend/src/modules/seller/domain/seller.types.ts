export type SellerLifecycleState =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CORRECTION_REQUESTED'
  | 'SUSPENDED'
  | 'BLOCKED'
  | 'REVERIFICATION_REQUIRED';

export interface SellerProfileRecord {
  sellerId: string;
  userId: string;
  displayName: string | null;
  entityType: string | null;
  lifecycleState: SellerLifecycleState;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SellerProfileRepository {
  findByUserId(userId: string): Promise<SellerProfileRecord | null>;
  findBySellerId(sellerId: string): Promise<SellerProfileRecord | null>;
  insert(profile: SellerProfileRecord): Promise<void>;
  insertIfAbsent(profile: SellerProfileRecord): Promise<boolean>;
  update(profile: SellerProfileRecord): Promise<void>;
  updateLifecycle(profile: SellerProfileRecord): Promise<void>;
  appendStatusHistory(input: {
    sellerStatusHistoryId: string;
    sellerId: string;
    priorState: string | null;
    newState: string;
    actorUserId: string;
    reasonCode: string;
    occurredAt: Date;
  }): Promise<void>;
}

export const SELLER_PROFILE_REPOSITORY = Symbol('SELLER_PROFILE_REPOSITORY');
