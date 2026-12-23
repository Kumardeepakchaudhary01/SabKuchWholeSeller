import { Controller, Get } from '@nestjs/common';

import { GetAppConfigUseCase } from '../application/get-app-config.use-case';

@Controller('app-config')
export class AppConfigController {
  constructor(private readonly appConfig: GetAppConfigUseCase) {}

  @Get()
  getAppConfig() {
    return this.appConfig.execute();
  }
}
