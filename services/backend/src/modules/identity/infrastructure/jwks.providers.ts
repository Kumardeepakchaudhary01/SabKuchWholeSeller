import {
  createLocalJWKSet,
  decodeProtectedHeader,
  importJWK,
  type JSONWebKeySet,
  type JWK,
} from 'jose';

import type { JwksProvider, JwtVerifyKey } from '../domain/identity.ports';

const ALLOWED_KTY = new Set(['RSA']);

export class RemoteJwksProvider implements JwksProvider {
  private cache = new Map<string, JwtVerifyKey>();
  private cacheExpiresAt = 0;
  private lastFetchAt = 0;
  private inflight: Promise<void> | null = null;

  constructor(
    private readonly jwksUri: string,
    private readonly cacheTtlMs: number,
    private readonly cooldownMs: number,
    private readonly fetchTimeoutMs: number,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async getKey(kid: string): Promise<JwtVerifyKey> {
    const now = Date.now();
    if (this.cache.has(kid) && now < this.cacheExpiresAt) {
      return this.cache.get(kid)!;
    }

    await this.refresh(now, !this.cache.has(kid));
    const key = this.cache.get(kid);
    if (!key) {
      throw new Error('Unknown signing key');
    }
    return key;
  }

  private async refresh(now: number, unknownKid: boolean): Promise<void> {
    if (this.inflight) {
      await this.inflight;
      return;
    }

    const cacheValid = now < this.cacheExpiresAt && this.cache.size > 0;
    if (cacheValid && !unknownKid) {
      return;
    }
    if (unknownKid && now - this.lastFetchAt < this.cooldownMs && this.cache.size > 0) {
      return;
    }
    if (!unknownKid && cacheValid) {
      return;
    }

    this.inflight = this.fetchAndStore(now).finally(() => {
      this.inflight = null;
    });
    await this.inflight;
  }

  private async fetchAndStore(now: number): Promise<void> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.fetchTimeoutMs);
    try {
      const response = await this.fetcher(this.jwksUri, {
        method: 'GET',
        signal: controller.signal,
        headers: { accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error('JWKS unavailable');
      }
      const body = (await response.json()) as JSONWebKeySet;
      if (!body || !Array.isArray(body.keys)) {
        throw new Error('JWKS unavailable');
      }
      const next = new Map<string, JwtVerifyKey>();
      for (const jwk of body.keys) {
        if (!isUsableJwk(jwk) || !jwk.kid) {
          continue;
        }
        const key = await importJWK(jwk, 'RS256');
        next.set(jwk.kid, key);
      }
      if (next.size === 0) {
        throw new Error('JWKS unavailable');
      }
      this.cache = next;
      this.cacheExpiresAt = now + this.cacheTtlMs;
      this.lastFetchAt = now;
    } catch {
      this.lastFetchAt = now;
      if (this.cache.size === 0 || now >= this.cacheExpiresAt) {
        throw new Error('JWKS unavailable');
      }
    } finally {
      clearTimeout(timer);
    }
  }
}

export class StaticJwksProvider implements JwksProvider {
  private readonly localJwks;

  constructor(jwks: JSONWebKeySet) {
    this.localJwks = createLocalJWKSet(jwks);
  }

  async getKey(kid: string): Promise<JwtVerifyKey> {
    const key = await this.localJwks({ kid, alg: 'RS256' });
    return key;
  }
}

export class UnavailableJwksProvider implements JwksProvider {
  async getKey(): Promise<JwtVerifyKey> {
    throw new Error('JWKS unavailable');
  }
}

export function readKid(token: string): string | null {
  try {
    const header = decodeProtectedHeader(token);
    return typeof header.kid === 'string' && header.kid.length > 0 ? header.kid : null;
  } catch {
    return null;
  }
}

function isUsableJwk(jwk: JWK): boolean {
  return (
    jwk.kty !== undefined &&
    ALLOWED_KTY.has(jwk.kty) &&
    (jwk.alg === undefined || jwk.alg === 'RS256')
  );
}
