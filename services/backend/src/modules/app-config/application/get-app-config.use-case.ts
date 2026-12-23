import { ApiException } from '../../../common/http/api-exception';
import type { AppConfigService } from '../../../config/app-config.service';

export class GetAppConfigUseCase {
  constructor(private readonly config: AppConfigService) {}

  execute(): {
    platforms: Array<{
      name: 'ANDROID' | 'IOS';
      minimumSupportedVersion: string;
      recommendedVersion: string;
      upgradeMode: 'NONE' | 'SOFT' | 'HARD';
    }>;
    serverTime: string;
  } {
    const androidMin = this.config.androidMinVersion;
    const androidRecommended = this.config.androidRecommendedVersion;
    const iosMin = this.config.iosMinVersion;
    const iosRecommended = this.config.iosRecommendedVersion;
    if (!androidMin || !androidRecommended || !iosMin || !iosRecommended) {
      throw new ApiException({
        status: 503,
        code: 'DEPENDENCY.TIMEOUT',
        title: 'Service unavailable',
        detail: 'Application version policy is not configured.',
        errorClass: 'SYSTEM',
        retryable: true,
      });
    }

    return {
      platforms: [
        {
          name: 'ANDROID',
          minimumSupportedVersion: androidMin,
          recommendedVersion: androidRecommended,
          upgradeMode: this.config.upgradeMode,
        },
        {
          name: 'IOS',
          minimumSupportedVersion: iosMin,
          recommendedVersion: iosRecommended,
          upgradeMode: this.config.upgradeMode,
        },
      ],
      serverTime: new Date().toISOString(),
    };
  }
}
