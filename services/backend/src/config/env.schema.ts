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
    S3_ENDPOINT: z.string().url().optional(),
    SQS_ENDPOINT: z.string().url().optional(),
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

    if (value.APP_ENV === 'production' && liveFlags.some(Boolean)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Live commerce/provider flags cannot be enabled until LLD decision and provider gates are evidenced.',
      });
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
