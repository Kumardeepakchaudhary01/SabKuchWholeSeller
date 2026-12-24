import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function loadLocalEnv(): void {
  const envPath = resolve(__dirname, '../../../../.env');
  const examplePath = resolve(__dirname, '../../../../.env.example');
  const path = existsSync(envPath) ? envPath : examplePath;
  if (!existsSync(path)) {
    return;
  }

  const contents = readFileSync(path, 'utf8');
  for (const line of contents.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const separator = trimmed.indexOf('=');
    if (separator <= 0) {
      continue;
    }
    const key = trimmed.slice(0, separator);
    const value = trimmed.slice(separator + 1);
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }

  process.env.NODE_ENV ??= 'test';
  process.env.APP_ENV ??= 'local';
  process.env.DOCUMENT_STORAGE_ADAPTER ??= 'memory';
  process.env.DOCUMENT_KMS_ADAPTER ??= 'local';
  process.env.DOCUMENT_SCANNER_ADAPTER ??= 'fixture';
}
