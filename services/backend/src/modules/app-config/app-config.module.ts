import { Module } from '@nestjs/common';

import { AppConfigService } from '../../config/app-config.service';
import { GetAppConfigUseCase } from './application/get-app-config.use-case';
import { AppConfigController } from './presentation/app-config.controller';

@Module({
  controllers: [AppConfigController],
  providers: [
    {
      provide: GetAppConfigUseCase,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => new GetAppConfigUseCase(config),
    },
  ],
})
export class AppConfigModule {}
