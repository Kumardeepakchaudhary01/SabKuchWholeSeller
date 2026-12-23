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
  GetSellerProfileUseCase,
  UpdateSellerProfileUseCase,
} from '../application/seller-profile.use-cases';
import { EmptyQueryDto, UpdateSellerProfileDto } from './seller.dto';

@Controller('sellers')
export class SellerController {
  constructor(
    @Inject(GetSellerProfileUseCase) private readonly getProfile: GetSellerProfileUseCase,
    @Inject(UpdateSellerProfileUseCase) private readonly updateProfile: UpdateSellerProfileUseCase,
  ) {}

  @Get('me')
  @RequireActiveRole('SELLER')
  @RequirePermissions('seller.profile.read')
  async getOwnProfile(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Query() _query: EmptyQueryDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.getProfile.execute(principal, auditContext(request));
  }

  @Patch('me')
  @RequireActiveRole('SELLER')
  @RequirePermissions('seller.profile.update')
  async updateOwnProfile(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Body() body: UpdateSellerProfileDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.updateProfile.execute(
      principal,
      {
        displayName: body.displayName,
        entityType: body.entityType,
        version: body.version,
      },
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
