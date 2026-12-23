import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { JwtVerifier } from '../application/jwt-verifier.service';
import { unauthenticated } from '../application/auth-exceptions';
import { PrincipalResolver } from '../application/principal-resolver.service';
import {
  PRINCIPAL_KEY,
  VERIFIED_TOKEN_KEY,
  type RequestPrincipal,
  type VerifiedAccessToken,
} from '../domain/identity.types';
import { IS_PUBLIC_KEY } from './auth.decorators';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(JwtVerifier) private readonly jwtVerifier: JwtVerifier,
    @Inject(PrincipalResolver) private readonly principals: PrincipalResolver,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.isPublic(context)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<
      Request & {
        [PRINCIPAL_KEY]?: RequestPrincipal;
        [VERIFIED_TOKEN_KEY]?: VerifiedAccessToken;
        query: Record<string, unknown>;
      }
    >();

    if (hasTokenQuery(request.query)) {
      throw unauthenticated();
    }

    const token = extractBearer(request.headers.authorization);
    const verified = await this.jwtVerifier.verifyAccessToken(token);
    const principal = await this.principals.resolve(verified);
    request[VERIFIED_TOKEN_KEY] = verified;
    request[PRINCIPAL_KEY] = principal;
    return true;
  }

  private isPublic(context: ExecutionContext): boolean {
    return this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
  }
}

function extractBearer(header: string | string[] | undefined): string {
  const value = Array.isArray(header) ? header[0] : header;
  if (!value || !value.startsWith('Bearer ')) {
    throw unauthenticated();
  }
  const token = value.slice('Bearer '.length).trim();
  if (!token || token.includes(' ')) {
    throw unauthenticated();
  }
  return token;
}

function hasTokenQuery(query: Record<string, unknown>): boolean {
  return ['access_token', 'id_token', 'token', 'refresh_token'].some((key) => key in query);
}
