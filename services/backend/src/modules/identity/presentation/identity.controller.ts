import { Body, Controller, Get, HttpCode, Inject, Post, Req } from '@nestjs/common';
import type { Request } from 'express';

import {
  REQUEST_CONTEXT_KEY,
  type RequestContext,
} from '../../../common/request-context/request-context';
import {
  GetMeUseCase,
  LogoutUseCase,
  SetActiveRoleUseCase,
} from '../application/identity.use-cases';
import { PRINCIPAL_KEY, type RequestPrincipal } from '../domain/identity.types';
import { CurrentPrincipal } from './current-principal.decorator';
import { SetActiveRoleDto } from './identity.dto';

@Controller()
export class IdentityController {
  constructor(
    @Inject(GetMeUseCase) private readonly getMe: GetMeUseCase,
    @Inject(LogoutUseCase) private readonly logout: LogoutUseCase,
    @Inject(SetActiveRoleUseCase) private readonly setActiveRole: SetActiveRoleUseCase,
  ) {}

  @Get('me')
  getCurrentUser(@CurrentPrincipal() principal: RequestPrincipal) {
    return this.getMe.execute(principal);
  }

  @Post('auth/logout')
  @HttpCode(200)
  async logoutCurrent(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Req()
    request: Request & {
      [REQUEST_CONTEXT_KEY]?: RequestContext;
      [PRINCIPAL_KEY]?: RequestPrincipal;
    },
  ) {
    const context = request[REQUEST_CONTEXT_KEY];
    return this.logout.execute(principal, {
      requestId: context?.requestId ?? 'unknown',
      correlationId: context?.correlationId ?? 'unknown',
      traceId: context?.traceId ?? 'unknown',
    });
  }

  @Post('session/active-role')
  @HttpCode(200)
  async selectActiveRole(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Body() body: SetActiveRoleDto,
  ) {
    return this.setActiveRole.execute(principal, body.role);
  }
}
