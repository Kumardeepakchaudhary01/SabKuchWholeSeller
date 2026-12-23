import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { configureHttpApp } from './common/http/configure-http-app';
import { AppConfigService } from './config/app-config.service';

export async function bootstrapApi(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.enableShutdownHooks();
  configureHttpApp(app);

  const config = app.get(AppConfigService);
  await app.listen(config.port);
}
