export const UNIT_OF_WORK = Symbol('UNIT_OF_WORK');

export interface TenantContextInput {
  userId: string;
  actorRef: string;
  buyerId?: string | null;
  sellerId?: string | null;
  adminReview?: boolean;
}

export interface UnitOfWork {
  runInTransaction<T>(work: () => Promise<T>): Promise<T>;
  isInTransaction(): boolean;
  setTenantContext?(input: TenantContextInput): Promise<void>;
}
