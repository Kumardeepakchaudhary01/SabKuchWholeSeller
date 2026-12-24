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
    sellerGrantActive: true,
    sellerLifecycleState: 'APPROVED',
    sellerOperationalAccess: true,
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

  async findBySellerId(sellerId: string): Promise<SellerProfileRecord | null> {
    return this.rows.get(sellerId) ?? null;
  }

  async insert(profile: SellerProfileRecord): Promise<void> {
    this.rows.set(profile.sellerId, profile);
  }

  async insertIfAbsent(profile: SellerProfileRecord): Promise<boolean> {
    if ([...this.rows.values()].some((row) => row.userId === profile.userId)) {
      return false;
    }
    this.rows.set(profile.sellerId, profile);
    return true;
  }

  async update(profile: SellerProfileRecord): Promise<void> {
    this.rows.set(profile.sellerId, profile);
  }

  async updateLifecycle(profile: SellerProfileRecord): Promise<void> {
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

function seedSeller(profiles: MemorySellerProfiles): SellerProfileRecord {
  const profile: SellerProfileRecord = {
    sellerId: '01900000-0000-7000-8000-00000000s001',
    userId: sellerPrincipal().userId,
    displayName: null,
    entityType: null,
    lifecycleState: 'DRAFT',
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  profiles.rows.set(profile.sellerId, profile);
  return profile;
}

describe('Seller profile use cases', () => {
  it('returns the provisioned Seller profile without creating history', async () => {
    const profiles = new MemorySellerProfiles();
    seedSeller(profiles);
    const result = await new GetSellerProfileUseCase(profiles, unitOfWork() as never).execute(
      sellerPrincipal(),
    );
    expect(result.lifecycleState).toBe('DRAFT');
    expect(profiles.history).toEqual([]);
  });

  it('returns not provisioned when the Seller profile is missing', async () => {
    const profiles = new MemorySellerProfiles();
    await expect(
      new GetSellerProfileUseCase(profiles, unitOfWork() as never).execute(sellerPrincipal()),
    ).rejects.toMatchObject({ code: 'PROFILE.NOT_PROVISIONED' });
    expect(profiles.rows.size).toBe(0);
  });

  it('rejects Buyer principals', async () => {
    const useCase = new GetSellerProfileUseCase(new MemorySellerProfiles(), unitOfWork() as never);
    await expect(
      useCase.execute(
        sellerPrincipal({
          availableRoles: ['BUYER'],
          sellerAccessApproved: false,
          sellerOperationalAccess: false,
        }),
      ),
    ).rejects.toEqual(forbidden());
  });

  it('updates display fields without changing lifecycle state', async () => {
    const profiles = new MemorySellerProfiles();
    seedSeller(profiles);
    const audit = { append: jest.fn(async () => 'audit') };
    const updated = await new UpdateSellerProfileUseCase(
      profiles,
      unitOfWork() as never,
      audit as never,
    ).execute(
      sellerPrincipal(),
      { displayName: 'Mill A', entityType: 'PROPRIETOR', version: 1 },
      context,
    );
    expect(updated.displayName).toBe('Mill A');
    expect(updated.lifecycleState).toBe('DRAFT');
    expect(updated.version).toBe(2);
  });
});
