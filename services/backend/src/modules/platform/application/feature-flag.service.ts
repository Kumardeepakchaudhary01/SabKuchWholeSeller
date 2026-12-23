import { Injectable } from '@nestjs/common';

import type { FeatureFlagRepository } from '../domain/platform.ports';

@Injectable()
export class FeatureFlagService {
  constructor(private readonly flags: FeatureFlagRepository) {}

  async isEnabled(flagKey: string): Promise<boolean> {
    const flag = await this.flags.findByKey(flagKey);
    return flag?.enabled === true;
  }

  async listFlags(): Promise<Array<{ flagKey: string; enabled: boolean }>> {
    const flags = await this.flags.listAll();
    return flags.map((flag) => ({ flagKey: flag.flagKey, enabled: flag.enabled }));
  }
}
