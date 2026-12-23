import { Inject, Injectable } from '@nestjs/common';

import {
  DEPENDENCY_PROBES,
  type DependencyProbe,
  type DependencyProbeResult,
} from './ports/dependency-probe.port';

export interface ReadinessResult {
  ready: boolean;
  status: 'ready' | 'not_ready';
  dependencies: DependencyProbeResult[];
}

@Injectable()
export class GetReadinessUseCase {
  constructor(@Inject(DEPENDENCY_PROBES) private readonly probes: DependencyProbe[]) {}

  async execute(): Promise<ReadinessResult> {
    const dependencies = await Promise.all(this.probes.map((probe) => probe.check()));
    const ready = dependencies
      .filter((dependency) => dependency.critical)
      .every((dependency) => dependency.status === 'up');

    return {
      ready,
      status: ready ? 'ready' : 'not_ready',
      dependencies,
    };
  }
}
