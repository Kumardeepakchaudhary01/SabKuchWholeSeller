import { Module } from '@nestjs/common';

import { GetDependenciesUseCase } from './application/get-dependencies.use-case';
import { GetLivenessUseCase } from './application/get-liveness.use-case';
import { GetReadinessUseCase } from './application/get-readiness.use-case';
import { DEPENDENCY_PROBES } from './application/ports/dependency-probe.port';
import { MeilisearchProbe } from './infrastructure/meilisearch.probe';
import { PostgresProbe } from './infrastructure/postgres.probe';
import { RedisProbe } from './infrastructure/redis.probe';
import { HealthController } from './presentation/health.controller';

@Module({
  controllers: [HealthController],
  providers: [
    GetLivenessUseCase,
    GetReadinessUseCase,
    GetDependenciesUseCase,
    PostgresProbe,
    RedisProbe,
    MeilisearchProbe,
    {
      provide: DEPENDENCY_PROBES,
      inject: [PostgresProbe, RedisProbe, MeilisearchProbe],
      useFactory: (postgres: PostgresProbe, redis: RedisProbe, meilisearch: MeilisearchProbe) => [
        postgres,
        redis,
        meilisearch,
      ],
    },
  ],
})
export class HealthModule {}
