import { z } from 'zod';

import { loadDotEnvFile } from './load-dotenv';

const booleanFromEnv = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((value) => value === true || value === 'true');

export const envSchema = z
  .object({
    APP_ENV: z.enum(['local', 'development', 'staging', 'production']),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    SERVICE_NAME: z.string().min(1).default('sabkuch-api'),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
    DATABASE_URL: z.string().min(1),
    DATABASE_MIGRATION_URL: z.string().min(1).optional(),
    DATABASE_POOL_MAX: z.coerce.number().int().positive().max(50).default(10),
    DATABASE_POOL_IDLE_MS: z.coerce.number().int().positive().default(10_000),
    DATABASE_CONNECT_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),
    DATABASE_STATEMENT_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),
    DATABASE_LOCK_TIMEOUT_MS: z.coerce.number().int().positive().default(2_000),
    REDIS_URL: z.string().min(1),
    MEILISEARCH_URL: z.string().url().optional(),
    MEILISEARCH_API_KEY: z.string().optional(),
    AWS_REGION: z.string().min(1).default('ap-south-1'),
    AUTH_MODE: z.enum(['local', 'cognito']).default('local'),
    AUTH_LOCAL_ISSUER: z.string().min(1).default('https://auth.local.sabkuch.invalid'),
    AUTH_LOCAL_MOBILE_CLIENT_ID: z.string().min(1).default('sabkuch-local-mobile'),
    AUTH_LOCAL_ADMIN_CLIENT_ID: z.string().min(1).default('sabkuch-local-admin'),
    AUTH_LOCAL_JWKS_URI: z.string().min(1).optional(),
    COGNITO_USER_POOL_ID: z.string().min(1).optional(),
    COGNITO_ISSUER: z.string().min(1).optional(),
    COGNITO_CLIENT_ID: z.string().min(1).optional(),
    COGNITO_ADMIN_CLIENT_ID: z.string().min(1).optional(),
    COGNITO_JWKS_URI: z.string().min(1).optional(),
    AUTH_JWKS_CACHE_TTL_MS: z.coerce.number().int().positive().max(3_600_000).default(600_000),
    AUTH_JWKS_COOLDOWN_MS: z.coerce.number().int().positive().max(300_000).default(30_000),
    AUTH_JWKS_FETCH_TIMEOUT_MS: z.coerce.number().int().positive().max(15_000).default(3_000),
    AUTH_CLOCK_TOLERANCE_SEC: z.coerce.number().int().min(0).max(30).default(5),
    S3_ENDPOINT: z.string().url().optional(),
    SQS_ENDPOINT: z.string().url().optional(),
    S3_QUARANTINE_BUCKET: z.string().min(1).optional(),
    S3_CLEAN_BUCKET: z.string().min(1).optional(),
    AWS_ACCESS_KEY_ID: z.string().min(1).optional(),
    AWS_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    DOCUMENT_STORAGE_ADAPTER: z.enum(['memory', 's3']).default('memory'),
    DOCUMENT_KMS_ADAPTER: z.enum(['local']).default('local'),
    DOCUMENT_SCANNER_ADAPTER: z.enum(['fixture']).default('fixture'),
    DOCUMENT_LOCAL_MASTER_KEY: z.string().min(16).default('local-dev-only-m8-master-key'),
    IDEMPOTENCY_RETENTION_DAYS: z.coerce.number().int().positive().max(30).default(7),
    APP_ANDROID_MIN_VERSION: z.string().min(1).optional(),
    APP_ANDROID_RECOMMENDED_VERSION: z.string().min(1).optional(),
    APP_IOS_MIN_VERSION: z.string().min(1).optional(),
    APP_IOS_RECOMMENDED_VERSION: z.string().min(1).optional(),
    APP_UPGRADE_MODE: z.enum(['NONE', 'SOFT', 'HARD']).default('NONE'),
    COMMERCE_LIVE_ENABLED: booleanFromEnv.default(false),
    PAYMENTS_LIVE_ENABLED: booleanFromEnv.default(false),
    INVOICES_LIVE_ENABLED: booleanFromEnv.default(false),
    REFUNDS_LIVE_ENABLED: booleanFromEnv.default(false),
    PAYOUTS_LIVE_ENABLED: booleanFromEnv.default(false),
    OBD_LIVE_ENABLED: booleanFromEnv.default(false),
    AGORA_LIVE_ENABLED: booleanFromEnv.default(false),
    DOCUMENT_REVIEW_ENABLED: booleanFromEnv.default(false),
  })
  .superRefine((value, ctx) => {
    const liveFlags = [
      value.COMMERCE_LIVE_ENABLED,
      value.PAYMENTS_LIVE_ENABLED,
      value.INVOICES_LIVE_ENABLED,
      value.REFUNDS_LIVE_ENABLED,
      value.PAYOUTS_LIVE_ENABLED,
      value.OBD_LIVE_ENABLED,
      value.AGORA_LIVE_ENABLED,
    ];

    if (
      (value.APP_ENV === 'staging' || value.APP_ENV === 'production') &&
      (value.DOCUMENT_STORAGE_ADAPTER !== 's3' ||
        value.DOCUMENT_SCANNER_ADAPTER === 'fixture' ||
        value.DOCUMENT_KMS_ADAPTER === 'local')
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Local document storage, KMS or scanner simulators cannot be used in staging or production.',
      });
    }

    if (value.APP_ENV === 'production' && liveFlags.some(Boolean)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Live commerce/provider flags cannot be enabled until LLD decision and provider gates are evidenced.',
      });
    }

    const placeholder = (candidate: string | undefined): boolean =>
      !candidate || candidate.startsWith('your-test-');

    if (value.APP_ENV === 'staging' || value.APP_ENV === 'production') {
      if (value.AUTH_MODE !== 'cognito') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['AUTH_MODE'],
          message: 'AUTH_MODE must be cognito outside local/development.',
        });
      }
      if (
        placeholder(value.COGNITO_USER_POOL_ID) ||
        placeholder(value.COGNITO_ISSUER) ||
        placeholder(value.COGNITO_CLIENT_ID) ||
        placeholder(value.COGNITO_ADMIN_CLIENT_ID) ||
        placeholder(value.COGNITO_JWKS_URI)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['COGNITO_USER_POOL_ID'],
          message: 'Cognito configuration is required and must not use placeholder values.',
        });
      }
      const expectedIssuer = `https://cognito-idp.${value.AWS_REGION}.amazonaws.com/${value.COGNITO_USER_POOL_ID ?? ''}`;
      if (value.COGNITO_ISSUER && value.COGNITO_ISSUER !== expectedIssuer) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['COGNITO_ISSUER'],
          message: 'COGNITO_ISSUER must match the configured region and user pool.',
        });
      }
      if (value.COGNITO_JWKS_URI && !value.COGNITO_JWKS_URI.startsWith('https://')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['COGNITO_JWKS_URI'],
          message: 'COGNITO_JWKS_URI must use HTTPS.',
        });
      }
    }

    if (
      value.AUTH_MODE === 'cognito' &&
      (value.APP_ENV === 'local' || value.APP_ENV === 'development')
    ) {
      if (
        placeholder(value.COGNITO_USER_POOL_ID) ||
        placeholder(value.COGNITO_CLIENT_ID) ||
        placeholder(value.COGNITO_ADMIN_CLIENT_ID) ||
        placeholder(value.COGNITO_JWKS_URI)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['AUTH_MODE'],
          message: 'AUTH_MODE=cognito requires real non-placeholder Cognito configuration.',
        });
      }
    }

    if (value.APP_ENV !== 'local' && value.APP_ENV !== 'development') {
      if (
        !value.DATABASE_URL.startsWith('postgresql://') &&
        !value.DATABASE_URL.startsWith('postgres://')
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['DATABASE_URL'],
          message: 'DATABASE_URL must be a PostgreSQL connection string.',
        });
      }
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  if (raw === process.env) {
    loadDotEnvFile();
  }
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid configuration: ${details}`);
  }
  return parsed.data;
}
