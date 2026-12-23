import { Global, Module } from '@nestjs/common';
import { createLogger } from '@sabkuch/observability';
import type { Logger } from 'pino';

import { AppConfigService } from '../../config/app-config.service';

export const APP_LOGGER = Symbol('APP_LOGGER');

@Global()
@Module({
  providers: [
    {
      provide: APP_LOGGER,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService): Logger =>
        createLogger({
          service: config.serviceName,
          environment: config.appEnv,
          level: config.logLevel,
        }),
    },
  ],
  exports: [APP_LOGGER],
})
export class LoggerModule {}
