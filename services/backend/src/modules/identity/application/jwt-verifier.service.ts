import { decodeProtectedHeader, jwtVerify, type KeyLike } from 'jose';

import type { JwksProvider, JwtVerificationConfig } from '../domain/identity.ports';
import type { VerifiedAccessToken } from '../domain/identity.types';
import { ApiException } from '../../../common/http/api-exception';
import { unauthenticated } from './auth-exceptions';

const ALLOWED_ALGORITHMS = ['RS256'] as const;

export class JwtVerifier {
  constructor(
    private readonly jwks: JwksProvider,
    private readonly config: JwtVerificationConfig,
  ) {}

  async verifyAccessToken(token: string): Promise<VerifiedAccessToken> {
    try {
      const header = decodeProtectedHeader(token);
      if (header.alg !== 'RS256' || typeof header.kid !== 'string' || header.kid.length === 0) {
        throw unauthenticated();
      }

      const { payload } = await jwtVerify(
        token,
        async (protectedHeader) => {
          if (protectedHeader.alg !== 'RS256' || typeof protectedHeader.kid !== 'string') {
            throw unauthenticated();
          }
          return (await this.jwks.getKey(protectedHeader.kid)) as KeyLike;
        },
        {
          issuer: this.config.issuer,
          algorithms: [...ALLOWED_ALGORITHMS],
          clockTolerance: this.config.clockToleranceSec,
        },
      );

      if (payload.token_use !== 'access') {
        throw unauthenticated();
      }
      if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
        throw unauthenticated();
      }
      if (typeof payload.jti !== 'string' || payload.jti.length === 0) {
        throw unauthenticated();
      }
      if (typeof payload.client_id !== 'string' || payload.client_id.length === 0) {
        throw unauthenticated();
      }
      if (typeof payload.exp !== 'number' || typeof payload.iat !== 'number') {
        throw unauthenticated();
      }
      if (payload.nbf !== undefined && typeof payload.nbf !== 'number') {
        throw unauthenticated();
      }

      const identityKind =
        payload.client_id === this.config.adminClientId
          ? 'ADMIN'
          : payload.client_id === this.config.mobileClientId
            ? 'MOBILE'
            : null;
      if (!identityKind) {
        throw unauthenticated();
      }

      return {
        sub: payload.sub,
        jti: payload.jti,
        clientId: payload.client_id,
        tokenUse: 'access',
        issuer: this.config.issuer,
        expiresAt: new Date(payload.exp * 1000),
        issuedAt: new Date(payload.iat * 1000),
        identityKind,
      };
    } catch (error) {
      if (error instanceof ApiException) {
        throw error;
      }
      throw unauthenticated();
    }
  }
}
