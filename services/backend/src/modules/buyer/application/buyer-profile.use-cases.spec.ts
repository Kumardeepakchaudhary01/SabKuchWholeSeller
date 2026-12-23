import { forbidden } from '../../identity/application/auth-exceptions';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import type { BuyerProfileRecord, BuyerProfileRepository } from '../domain/buyer.types';
import { GetBuyerProfileUseCase, UpdateBuyerProfileUseCase } from './buyer-profile.use-cases';

const context = { requestId: 'req', correlationId: 'corr', traceId: 'trace' };

function buyerPrincipal(overrides: Partial<RequestPrincipal> = {}): RequestPrincipal {
  return {
    userId: '01900000-0000-7000-8000-00000000buy1',
    cognitoSub: 'sub',
    identityKind: 'MOBILE',
    status: 'ACTIVE',
    sessionId: '01900000-0000-7000-8000-00000000ses1',
    availableRoles: ['BUYER'],
    activeRole: 'BUYER',
    roleVersion: 1,
    permissions: ['buyer.profile.read', 'buyer.profile.update'],
    sellerAccessApproved: false,
    createdAt: new Date(),
    lastAuthenticatedAt: new Date(),
    ...overrides,
  };
}

class MemoryBuyerProfiles implements BuyerProfileRepository {
  rows = new Map<string, BuyerProfileRecord>();

  async findByUserId(userId: string): Promise<BuyerProfileRecord | null> {
    return [...this.rows.values()].find((row) => row.userId === userId) ?? null;
  }

  async insert(profile: BuyerProfileRecord): Promise<void> {
    this.rows.set(profile.buyerId, profile);
  }

  async update(profile: BuyerProfileRecord): Promise<void> {
    this.rows.set(profile.buyerId, profile);
  }
}

function unitOfWork() {
  return {
    runInTransaction: async <T>(work: () => Promise<T>) => work(),
    setTenantContext: jest.fn(async () => undefined),
  };
}

describe('Buyer profile use cases', () => {
  it('bootstraps the authenticated Buyer profile and ignores client identity', async () => {
    const profiles = new MemoryBuyerProfiles();
    const uow = unitOfWork();
    const audit = { append: jest.fn(async () => 'audit') };
    const useCase = new GetBuyerProfileUseCase(profiles, uow as never, audit as never);

    const result = await useCase.execute(buyerPrincipal(), context);
    expect(result.profileStatus).toBe('INCOMPLETE');
    expect(result.displayName).toBeNull();
    expect(uow.setTenantContext).toHaveBeenCalledWith(
      expect.objectContaining({ userId: '01900000-0000-7000-8000-00000000buy1' }),
    );
    expect(audit.append).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'buyer.profile.created' }),
    );
  });

  it('rejects Seller or Admin principals', async () => {
    const useCase = new GetBuyerProfileUseCase(
      new MemoryBuyerProfiles(),
      unitOfWork() as never,
      { append: jest.fn() } as never,
    );
    await expect(
      useCase.execute(
        buyerPrincipal({ availableRoles: ['SELLER'], identityKind: 'MOBILE' }),
        context,
      ),
    ).rejects.toEqual(forbidden());
    await expect(
      useCase.execute(
        buyerPrincipal({ identityKind: 'ADMIN', availableRoles: ['ADMIN'] }),
        context,
      ),
    ).rejects.toEqual(forbidden());
  });

  it('updates display name with optimistic versioning', async () => {
    const profiles = new MemoryBuyerProfiles();
    const uow = unitOfWork();
    const audit = { append: jest.fn(async () => 'audit') };
    await new GetBuyerProfileUseCase(profiles, uow as never, audit as never).execute(
      buyerPrincipal(),
      context,
    );
    const current = await profiles.findByUserId(buyerPrincipal().userId);
    const updated = await new UpdateBuyerProfileUseCase(
      profiles,
      uow as never,
      audit as never,
    ).execute(buyerPrincipal(), { displayName: 'Shop A', version: current!.version }, context);
    expect(updated.displayName).toBe('Shop A');
    expect(updated.profileStatus).toBe('ACTIVE');
    expect(updated.version).toBe(2);
  });
});
