import { FeatureFlagService } from './feature-flag.service';
import type { FeatureFlagRepository } from '../domain/platform.ports';

describe('FeatureFlagService', () => {
  it('fails closed when a flag is missing or disabled', async () => {
    const repository: FeatureFlagRepository = {
      listAll: async () => [],
      findByKey: async (flagKey) =>
        flagKey === 'PAYMENTS_LIVE_ENABLED'
          ? {
              flagId: '01900000-0000-7000-8000-000000000111',
              flagKey,
              enabled: false,
              version: 1n,
              owner: 'platform',
              reason: 'gated',
              approvalEvidenceRef: null,
              effectiveAt: new Date(),
            }
          : null,
    };

    const service = new FeatureFlagService(repository);
    await expect(service.isEnabled('COMMERCE_LIVE_ENABLED')).resolves.toBe(false);
    await expect(service.isEnabled('PAYMENTS_LIVE_ENABLED')).resolves.toBe(false);
  });
});
