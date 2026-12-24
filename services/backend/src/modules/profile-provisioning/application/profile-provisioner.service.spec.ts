import { ProfileProvisionerService } from './profile-provisioner.service';
import type { BuyerProfileRecord, BuyerProfileRepository } from '../../buyer/domain/buyer.types';
import type {
  SellerProfileRecord,
  SellerProfileRepository,
} from '../../seller/domain/seller.types';

const context = {
  actorId: '01900000-0000-7000-8000-00000000ad00',
  actorRole: 'ADMIN',
  requestId: 'req',
  correlationId: 'corr',
  traceId: 'trace',
};

class MemoryBuyers implements BuyerProfileRepository {
  rows: BuyerProfileRecord[] = [];
  async findByUserId(userId: string) {
    return this.rows.find((row) => row.userId === userId) ?? null;
  }
  async insert(profile: BuyerProfileRecord) {
    this.rows.push(profile);
  }
  async insertIfAbsent(profile: BuyerProfileRecord) {
    if (this.rows.some((row) => row.userId === profile.userId)) {
      return false;
    }
    this.rows.push(profile);
    return true;
  }
  async update() {}
}

class MemorySellers implements SellerProfileRepository {
  rows: SellerProfileRecord[] = [];
  history: string[] = [];
  async findByUserId(userId: string) {
    return this.rows.find((row) => row.userId === userId) ?? null;
  }
  async findBySellerId(sellerId: string) {
    return this.rows.find((row) => row.sellerId === sellerId) ?? null;
  }
  async insert(profile: SellerProfileRecord) {
    this.rows.push(profile);
  }
  async insertIfAbsent(profile: SellerProfileRecord) {
    if (this.rows.some((row) => row.userId === profile.userId)) {
      return false;
    }
    this.rows.push(profile);
    return true;
  }
  async update() {}
  async updateLifecycle() {}
  async appendStatusHistory(input: { newState: string }) {
    this.history.push(input.newState);
  }
}

describe('ProfileProvisionerService', () => {
  it('creates Buyer and Seller profiles idempotently without approving Seller access', async () => {
    const buyers = new MemoryBuyers();
    const sellers = new MemorySellers();
    const audit = { append: jest.fn(async () => 'audit') };
    const unitOfWork = {
      isInTransaction: () => true,
      setTenantContext: jest.fn(async () => undefined),
    };
    const service = new ProfileProvisionerService(
      buyers,
      sellers,
      unitOfWork as never,
      audit as never,
    );

    await service.ensureBuyerProfile('01900000-0000-7000-8000-00000000buy1', context);
    await service.ensureBuyerProfile('01900000-0000-7000-8000-00000000buy1', context);
    await service.ensureSellerProfile('01900000-0000-7000-8000-00000000sel1', context);
    await service.ensureSellerProfile('01900000-0000-7000-8000-00000000sel1', context);

    expect(buyers.rows).toHaveLength(1);
    expect(sellers.rows).toHaveLength(1);
    expect(sellers.rows[0]?.lifecycleState).toBe('DRAFT');
    expect(sellers.history).toEqual(['DRAFT']);
    expect(audit.append).toHaveBeenCalledTimes(2);
  });
});
