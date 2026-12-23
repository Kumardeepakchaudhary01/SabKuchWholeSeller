import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppConfigService } from '../../config/app-config.service';
import { DatabaseLifecycle } from './database.lifecycle';
import { TypeOrmUnitOfWork } from './typeorm-unit-of-work';
import { createTypeOrmOptions } from './typeorm-options';
import { UNIT_OF_WORK } from './unit-of-work';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        ...createTypeOrmOptions({
          databaseUrl: config.databaseUrl,
          poolMax: config.databasePoolMax,
          poolIdleMs: config.databasePoolIdleMs,
          connectTimeoutMs: config.databaseConnectTimeoutMs,
          statementTimeoutMs: config.databaseStatementTimeoutMs,
          lockTimeoutMs: config.databaseLockTimeoutMs,
        }),
        autoLoadEntities: false,
        retryAttempts: 2,
        retryDelay: 1000,
      }),
    }),
  ],
  providers: [
    DatabaseLifecycle,
    TypeOrmUnitOfWork,
    {
      provide: UNIT_OF_WORK,
      useExisting: TypeOrmUnitOfWork,
    },
  ],
  exports: [UNIT_OF_WORK, TypeOrmUnitOfWork],
})
export class DatabaseModule {}
