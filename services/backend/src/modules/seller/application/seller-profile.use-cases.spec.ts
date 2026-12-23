import { forbidden } from '../../identity/application/auth-exceptions';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import type { SellerProfileRecord, SellerProfileRepository } from '../domain/seller.types';
import { GetSellerProfileUseCase, UpdateSellerProfileUseCase } from './seller-profile.use-cases';

const context = { requestId: 'req', correlationId: 'corr', traceId: 'trace' };

function sellerPrincipal(overrides: Partial<RequestPrincipal> = {}): RequestPrincipal {
  return {
    userId: '01900000-0000-7000-8000-00000000sel1',
    cognitoSub: 'sub',
    identityKind: 'MOBILE',
    status: 'ACTIVE',
    sessionId: '01900000-0000-7000-8000-00000000ses1',
    availableRoles: ['SELLER'],
    activeRole: 'SELLER',
    roleVersion: 1,
    permissions: ['seller.profile.read', 'seller.profile.update'],
    sellerAccessApproved: true,
    createdAt: new Date(),
    lastAuthenticatedAt: new Date(),
    ...overrides,
  };
}

class MemorySellerProfiles implements SellerProfileRepository {
  rows = new Map<string, SellerProfileRecord>();
  history: string[] = [];

  async findByUserId(userId: string): Promise<SellerProfileRecord | null> {
    return [...this.rows.values()].find((row) => row.userId === userId) ?? null;
  }

  async insert(profile: SellerProfileRecord): Promise<void> {
    this.rows.set(profile.sellerId, profile);
  }

  async update(profile: SellerProfileRecord): Promise<void> {
    this.rows.set(profile.sellerId, profile);
  }

  async appendStatusHistory(input: { newState: string }): Promise<void> {
    this.history.push(input.newState);
  }
}

function unitOfWork() {
  return {
    runInTransaction: async <T>(work: () => Promise<T>) => work(),
    setTenantContext: jest.fn(async () => undefined),
  };
}

describe('Seller profile use cases', () => {
  it('bootstraps a DRAFT Seller profile for the authenticated principal', async () => {
    const profiles = new MemorySellerProfiles();
    const uow = unitOfWork();
    const audit = { append: jest.fn(async () => 'audit') };
    const result = await new GetSellerProfileUseCase(
      profiles,
      uow as never,
      audit as never,
    ).execute(sellerPrincipal(), context);
    expect(result.lifecycleState).toBe('DRAFT');
    expect(result.sellerAccessApproved).toBe(true);
    expect(profiles.history).toEqual(['DRAFT']);
  });

  it('rejects Buyer principals', async () => {
    const useCase = new GetSellerProfileUseCase(
      new MemorySellerProfiles(),
      unitOfWork() as never,
      { append: jest.fn() } as never,
    );
    await expect(
      useCase.execute(
        sellerPrincipal({ availableRoles: ['BUYER'], sellerAccessApproved: false }),
        context,
      ),
    ).rejects.toEqual(forbidden());
  });

  it('updates display fields without changing lifecycle state', async () => {
    const profiles = new MemorySellerProfiles();
    const uow = unitOfWork();
    const audit = { append: jest.fn(async () => 'audit') };
    await new GetSellerProfileUseCase(profiles, uow as never, audit as never).execute(
      sellerPrincipal(),
      context,
    );
    const current = await profiles.findByUserId(sellerPrincipal().userId);
    const updated = await new UpdateSellerProfileUseCase(
      profiles,
      uow as never,
      audit as never,
    ).execute(
      sellerPrincipal(),
      { displayName: 'Mill A', entityType: 'PROPRIETOR', version: 1 },
      context,
    );
    expect(updated.displayName).toBe('Mill A');
    expect(updated.lifecycleState).toBe('DRAFT');
    expect(updated.version).toBe(current!.version + 1);
  });
});
