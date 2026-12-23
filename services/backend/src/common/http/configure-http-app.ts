import { ValidationPipe, type INestApplication } from '@nestjs/common';

import { validationExceptionFactory } from '../validation/validation-exception.factory';

export function configureHttpApp(app: INestApplication): void {
  app.setGlobalPrefix('api/v1', {
    exclude: ['health/live', 'health/ready', 'health/dependencies'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
}
