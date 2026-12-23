import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';

import { Public } from '../../identity/presentation/auth.decorators';
import { GetDependenciesUseCase } from '../application/get-dependencies.use-case';
import { GetLivenessUseCase } from '../application/get-liveness.use-case';
import { GetReadinessUseCase } from '../application/get-readiness.use-case';

@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly liveness: GetLivenessUseCase,
    private readonly readiness: GetReadinessUseCase,
    private readonly dependencies: GetDependenciesUseCase,
  ) {}

  @Get('live')
  getLiveness(): { status: 'ok' } {
    return this.liveness.execute();
  }

  @Get('ready')
  async getReadiness(): Promise<{ status: 'ready' }> {
    const result = await this.readiness.execute();
    if (!result.ready) {
      throw new ServiceUnavailableException();
    }
    return { status: 'ready' };
  }

  @Get('dependencies')
  async getDependencies(): Promise<{
    status: 'ready' | 'not_ready';
    dependencies: Array<{ name: string; status: string; critical: boolean }>;
  }> {
    const result = await this.dependencies.execute();
    return {
      status: result.status,
      dependencies: result.dependencies.map((dependency) => ({
        name: dependency.name,
        status: dependency.status,
        critical: dependency.critical,
      })),
    };
  }
}
