import { Global, Module } from '@nestjs/common';

import { AppConfigService } from './app-config.service';
import { loadEnv, type AppEnv } from './env.schema';

export const APP_ENV = Symbol('APP_ENV');

@Global()
@Module({
  providers: [
    {
      provide: APP_ENV,
      useFactory: (): AppEnv => loadEnv(),
    },
    {
      provide: AppConfigService,
      inject: [APP_ENV],
      useFactory: (env: AppEnv): AppConfigService => new AppConfigService(env),
    },
  ],
  exports: [AppConfigService, APP_ENV],
})
export class ConfigModule {}
