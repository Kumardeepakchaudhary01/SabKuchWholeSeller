import { Injectable } from '@nestjs/common';

import { AppConfigService } from '../../../config/app-config.service';
import type {
  DependencyProbe,
  DependencyProbeResult,
} from '../application/ports/dependency-probe.port';

@Injectable()
export class MeilisearchProbe implements DependencyProbe {
  readonly name = 'meilisearch';
  readonly critical = false;

  constructor(private readonly config: AppConfigService) {}

  async check(): Promise<DependencyProbeResult> {
    const baseUrl = this.config.meilisearchUrl;
    if (!baseUrl) {
      return { name: this.name, status: 'degraded', critical: this.critical };
    }

    try {
      const response = await fetch(`${baseUrl.replace(/\/$/, '')}/health`, {
        signal: AbortSignal.timeout(1000),
      });
      return {
        name: this.name,
        status: response.ok ? 'up' : 'degraded',
        critical: this.critical,
      };
    } catch {
      return { name: this.name, status: 'degraded', critical: this.critical };
    }
  }
}
