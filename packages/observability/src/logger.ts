import pino, { type Logger, type LoggerOptions } from 'pino';

import type { StructuredLogFields } from './log-fields';
import { redactRecord } from './redact';

export interface CreateLoggerInput {
  service: string;
  environment: string;
  level: string;
}

export function createLogger(input: CreateLoggerInput): Logger {
  const options: LoggerOptions = {
    level: input.level,
    base: {
      service: input.service,
      environment: input.environment,
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
      paths: [
        'otp',
        'password',
        'token',
        'accessToken',
        'refreshToken',
        'authorization',
        'cookie',
        'pan',
        'cvv',
        'bankAccount',
        'accountNumber',
        'kyc',
        'address',
        'req.headers.authorization',
        'req.headers.cookie',
      ],
      censor: '[REDACTED]',
    },
    formatters: {
      log(object) {
        return redactRecord(object);
      },
    },
  };

  return pino(options);
}

export function withRequestFields(
  logger: Logger,
  fields: Pick<StructuredLogFields, 'requestId' | 'correlationId' | 'traceId'>,
): Logger {
  return logger.child(fields);
}
