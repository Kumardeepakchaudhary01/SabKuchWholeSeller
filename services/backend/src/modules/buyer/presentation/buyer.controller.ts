import { Body, Controller, Get, Inject, Patch, Query, Req } from '@nestjs/common';
import type { Request } from 'express';

import {
  REQUEST_CONTEXT_KEY,
  type RequestContext,
} from '../../../common/request-context/request-context';
import { CurrentPrincipal } from '../../identity/presentation/current-principal.decorator';
import { RequireActiveRole, RequirePermissions } from '../../identity/presentation/auth.decorators';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import {
  GetBuyerProfileUseCase,
  UpdateBuyerProfileUseCase,
} from '../application/buyer-profile.use-cases';
import { EmptyQueryDto, UpdateBuyerProfileDto } from './buyer.dto';

@Controller('buyers')
export class BuyerController {
  constructor(
    @Inject(GetBuyerProfileUseCase) private readonly getProfile: GetBuyerProfileUseCase,
    @Inject(UpdateBuyerProfileUseCase) private readonly updateProfile: UpdateBuyerProfileUseCase,
  ) {}

  @Get('me')
  @RequireActiveRole('BUYER')
  @RequirePermissions('buyer.profile.read')
  async getOwnProfile(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Query() _query: EmptyQueryDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.getProfile.execute(principal, auditContext(request));
  }

  @Patch('me')
  @RequireActiveRole('BUYER')
  @RequirePermissions('buyer.profile.update')
  async updateOwnProfile(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Body() body: UpdateBuyerProfileDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.updateProfile.execute(
      principal,
      { displayName: body.displayName, version: body.version },
      auditContext(request),
    );
  }
}

function auditContext(request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext }): {
  requestId: string;
  correlationId: string;
  traceId: string;
} {
  return {
    requestId: request[REQUEST_CONTEXT_KEY]?.requestId ?? 'unknown',
    correlationId: request[REQUEST_CONTEXT_KEY]?.correlationId ?? 'unknown',
    traceId: request[REQUEST_CONTEXT_KEY]?.traceId ?? 'unknown',
  };
}
