import { MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

import { ProblemDetailsFilter } from './common/filters/problem-details.filter';
import { SuccessEnvelopeInterceptor } from './common/http/success-envelope.interceptor';
import { IdempotencyInterceptor } from './common/idempotency/idempotency.interceptor';
import { RequestIdMiddleware } from './common/request-context/request-id.middleware';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { LoggerModule } from './infrastructure/observability/logger.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { AdminBffModule } from './modules/admin-bff/admin-bff.module';
import { AppConfigModule } from './modules/app-config/app-config.module';
import { BuyerModule } from './modules/buyer/buyer.module';
import { ComplianceModule } from './modules/compliance/compliance.module';
import { DocumentModule } from './modules/document/document.module';
import { HealthModule } from './modules/health/health.module';
import { IdentityModule } from './modules/identity/identity.module';
import { PlatformModule } from './modules/platform/platform.module';
import { SellerModule } from './modules/seller/seller.module';

@Module({
  imports: [
    ConfigModule,
    LoggerModule,
    DatabaseModule,
    RedisModule,
    HealthModule,
    PlatformModule,
    AppConfigModule,
    IdentityModule,
    BuyerModule,
    SellerModule,
    DocumentModule,
    ComplianceModule,
    AdminBffModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: ProblemDetailsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: SuccessEnvelopeInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: IdempotencyInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
