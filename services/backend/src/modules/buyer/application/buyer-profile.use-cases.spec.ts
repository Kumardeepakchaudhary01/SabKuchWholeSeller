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
    sellerGrantActive: false,
    sellerLifecycleState: null,
    sellerOperationalAccess: false,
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

  async insertIfAbsent(profile: BuyerProfileRecord): Promise<boolean> {
    if ([...this.rows.values()].some((row) => row.userId === profile.userId)) {
      return false;
    }
    this.rows.set(profile.buyerId, profile);
    return true;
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

function seedBuyer(profiles: MemoryBuyerProfiles): BuyerProfileRecord {
  const profile: BuyerProfileRecord = {
    buyerId: '01900000-0000-7000-8000-00000000b001',
    userId: buyerPrincipal().userId,
    displayName: null,
    profileStatus: 'INCOMPLETE',
    businessProfileComplete: false,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  profiles.rows.set(profile.buyerId, profile);
  return profile;
}

describe('Buyer profile use cases', () => {
  it('returns the provisioned Buyer profile without creating one', async () => {
    const profiles = new MemoryBuyerProfiles();
    seedBuyer(profiles);
    const uow = unitOfWork();
    const result = await new GetBuyerProfileUseCase(profiles, uow as never).execute(
      buyerPrincipal(),
    );
    expect(result.profileStatus).toBe('INCOMPLETE');
    expect(profiles.rows.size).toBe(1);
  });

  it('returns not provisioned when the Buyer profile is missing', async () => {
    const profiles = new MemoryBuyerProfiles();
    await expect(
      new GetBuyerProfileUseCase(profiles, unitOfWork() as never).execute(buyerPrincipal()),
    ).rejects.toMatchObject({ code: 'PROFILE.NOT_PROVISIONED' });
    expect(profiles.rows.size).toBe(0);
  });

  it('rejects Seller or Admin principals', async () => {
    const useCase = new GetBuyerProfileUseCase(new MemoryBuyerProfiles(), unitOfWork() as never);
    await expect(
      useCase.execute(buyerPrincipal({ availableRoles: ['SELLER'], identityKind: 'MOBILE' })),
    ).rejects.toEqual(forbidden());
    await expect(
      useCase.execute(buyerPrincipal({ identityKind: 'ADMIN', availableRoles: ['ADMIN'] })),
    ).rejects.toEqual(forbidden());
  });

  it('updates display name without changing profile status', async () => {
    const profiles = new MemoryBuyerProfiles();
    seedBuyer(profiles);
    const uow = unitOfWork();
    const audit = { append: jest.fn(async () => 'audit') };
    const updated = await new UpdateBuyerProfileUseCase(
      profiles,
      uow as never,
      audit as never,
    ).execute(buyerPrincipal(), { displayName: 'Shop A', version: 1 }, context);
    expect(updated.displayName).toBe('Shop A');
    expect(updated.profileStatus).toBe('INCOMPLETE');
    expect(updated.version).toBe(2);
  });
});
