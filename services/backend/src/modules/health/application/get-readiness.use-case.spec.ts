import { GetReadinessUseCase } from './get-readiness.use-case';
import type { DependencyProbe } from './ports/dependency-probe.port';

describe('GetReadinessUseCase', () => {
  it('is ready when critical dependencies are up even if search is degraded', async () => {
    const probes: DependencyProbe[] = [
      {
        name: 'postgres',
        critical: true,
        check: async () => ({ name: 'postgres', status: 'up', critical: true }),
      },
      {
        name: 'meilisearch',
        critical: false,
        check: async () => ({ name: 'meilisearch', status: 'degraded', critical: false }),
      },
    ];

    const result = await new GetReadinessUseCase(probes).execute();
    expect(result.ready).toBe(true);
    expect(result.status).toBe('ready');
  });

  it('is not ready when a critical dependency is down', async () => {
    const probes: DependencyProbe[] = [
      {
        name: 'postgres',
        critical: true,
        check: async () => ({ name: 'postgres', status: 'down', critical: true }),
      },
    ];

    const result = await new GetReadinessUseCase(probes).execute();
    expect(result.ready).toBe(false);
    expect(result.status).toBe('not_ready');
  });
});
