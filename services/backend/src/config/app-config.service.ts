import { Injectable } from '@nestjs/common';

import type { AppEnv } from './env.schema';

@Injectable()
export class AppConfigService {
  constructor(private readonly env: AppEnv) {}

  get appEnv(): AppEnv['APP_ENV'] {
    return this.env.APP_ENV;
  }

  get nodeEnv(): AppEnv['NODE_ENV'] {
    return this.env.NODE_ENV;
  }

  get port(): number {
    return this.env.PORT;
  }

  get serviceName(): string {
    return this.env.SERVICE_NAME;
  }

  get logLevel(): string {
    return this.env.LOG_LEVEL;
  }

  get databaseUrl(): string {
    return this.env.DATABASE_URL;
  }

  get databasePoolMax(): number {
    return this.env.DATABASE_POOL_MAX;
  }

  get databasePoolIdleMs(): number {
    return this.env.DATABASE_POOL_IDLE_MS;
  }

  get databaseConnectTimeoutMs(): number {
    return this.env.DATABASE_CONNECT_TIMEOUT_MS;
  }

  get databaseStatementTimeoutMs(): number {
    return this.env.DATABASE_STATEMENT_TIMEOUT_MS;
  }

  get databaseLockTimeoutMs(): number {
    return this.env.DATABASE_LOCK_TIMEOUT_MS;
  }

  get redisUrl(): string {
    return this.env.REDIS_URL;
  }

  get documentStorageAdapter(): 'memory' | 's3' {
    return this.env.DOCUMENT_STORAGE_ADAPTER;
  }

  get documentLocalMasterKey(): string {
    return this.env.DOCUMENT_LOCAL_MASTER_KEY;
  }

  get s3Endpoint(): string | undefined {
    return this.env.S3_ENDPOINT;
  }

  get s3QuarantineBucket(): string | undefined {
    return this.env.S3_QUARANTINE_BUCKET;
  }

  get s3CleanBucket(): string | undefined {
    return this.env.S3_CLEAN_BUCKET;
  }

  get awsRegion(): string {
    return this.env.AWS_REGION;
  }

  get awsAccessKeyId(): string | undefined {
    return this.env.AWS_ACCESS_KEY_ID;
  }

  get awsSecretAccessKey(): string | undefined {
    return this.env.AWS_SECRET_ACCESS_KEY;
  }

  get meilisearchUrl(): string | undefined {
    return this.env.MEILISEARCH_URL;
  }

  get meilisearchApiKey(): string | undefined {
    return this.env.MEILISEARCH_API_KEY;
  }

  get idempotencyRetentionDays(): number {
    return this.env.IDEMPOTENCY_RETENTION_DAYS;
  }

  get androidMinVersion(): string | undefined {
    return this.env.APP_ANDROID_MIN_VERSION;
  }

  get androidRecommendedVersion(): string | undefined {
    return this.env.APP_ANDROID_RECOMMENDED_VERSION;
  }

  get iosMinVersion(): string | undefined {
    return this.env.APP_IOS_MIN_VERSION;
  }

  get iosRecommendedVersion(): string | undefined {
    return this.env.APP_IOS_RECOMMENDED_VERSION;
  }

  get upgradeMode(): 'NONE' | 'SOFT' | 'HARD' {
    return this.env.APP_UPGRADE_MODE;
  }

  get authMode(): AppEnv['AUTH_MODE'] {
    return this.env.AUTH_MODE;
  }

  get jwksUri(): string | undefined {
    return this.env.AUTH_MODE === 'cognito'
      ? this.env.COGNITO_JWKS_URI
      : this.env.AUTH_LOCAL_JWKS_URI;
  }

  get jwksCacheTtlMs(): number {
    return this.env.AUTH_JWKS_CACHE_TTL_MS;
  }

  get jwksCooldownMs(): number {
    return this.env.AUTH_JWKS_COOLDOWN_MS;
  }

  get jwksFetchTimeoutMs(): number {
    return this.env.AUTH_JWKS_FETCH_TIMEOUT_MS;
  }

  get jwtVerification(): {
    issuer: string;
    mobileClientId: string;
    adminClientId: string;
    clockToleranceSec: number;
  } {
    if (this.env.AUTH_MODE === 'cognito') {
      const poolId = this.env.COGNITO_USER_POOL_ID ?? '';
      return {
        issuer:
          this.env.COGNITO_ISSUER ??
          `https://cognito-idp.${this.env.AWS_REGION}.amazonaws.com/${poolId}`,
        mobileClientId: this.env.COGNITO_CLIENT_ID ?? '',
        adminClientId: this.env.COGNITO_ADMIN_CLIENT_ID ?? '',
        clockToleranceSec: this.env.AUTH_CLOCK_TOLERANCE_SEC,
      };
    }
    return {
      issuer: this.env.AUTH_LOCAL_ISSUER,
      mobileClientId: this.env.AUTH_LOCAL_MOBILE_CLIENT_ID,
      adminClientId: this.env.AUTH_LOCAL_ADMIN_CLIENT_ID,
      clockToleranceSec: this.env.AUTH_CLOCK_TOLERANCE_SEC,
    };
  }

  get liveFlags(): Record<string, boolean> {
    return {
      commerce: this.env.COMMERCE_LIVE_ENABLED,
      payments: this.env.PAYMENTS_LIVE_ENABLED,
      invoices: this.env.INVOICES_LIVE_ENABLED,
      refunds: this.env.REFUNDS_LIVE_ENABLED,
      payouts: this.env.PAYOUTS_LIVE_ENABLED,
      obd: this.env.OBD_LIVE_ENABLED,
      agora: this.env.AGORA_LIVE_ENABLED,
      documentReview: this.env.DOCUMENT_REVIEW_ENABLED,
    };
  }
}
