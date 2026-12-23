import { Controller, Get } from '@nestjs/common';

import { Public } from '../../identity/presentation/auth.decorators';
import { GetAppConfigUseCase } from '../application/get-app-config.use-case';

@Public()
@Controller('app-config')
export class AppConfigController {
  constructor(private readonly appConfig: GetAppConfigUseCase) {}

  @Get()
  getAppConfig() {
    return this.appConfig.execute();
  }
}
