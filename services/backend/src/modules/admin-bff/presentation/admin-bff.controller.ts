import { Controller, Get, Inject, Query, Req } from '@nestjs/common';
import type { Request } from 'express';

import {
  REQUEST_CONTEXT_KEY,
  type RequestContext,
} from '../../../common/request-context/request-context';
import { CurrentPrincipal } from '../../identity/presentation/current-principal.decorator';
import { AdminOnly, RequirePermissions } from '../../identity/presentation/auth.decorators';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import { parseAdminListQuery } from '../application/admin-query';
import {
  GetAdminMeUseCase,
  GetAdminNavigationUseCase,
  GetAdminOverviewUseCase,
} from '../application/admin-bff.use-cases';
import { AdminListQueryDto, EmptyQueryDto } from './admin-query.dto';

@Controller('admin')
@AdminOnly()
export class AdminBffController {
  constructor(
    @Inject(GetAdminMeUseCase) private readonly getMe: GetAdminMeUseCase,
    @Inject(GetAdminNavigationUseCase) private readonly getNavigation: GetAdminNavigationUseCase,
    @Inject(GetAdminOverviewUseCase) private readonly getOverview: GetAdminOverviewUseCase,
  ) {}

  @Get('me')
  async getAdminMe(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Query() _query: EmptyQueryDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.getMe.execute(principal, auditContext(request));
  }

  @Get('navigation')
  async getAdminNavigation(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Query() _query: EmptyQueryDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.getNavigation.execute(principal, auditContext(request));
  }

  @Get('overview')
  @RequirePermissions('admin.dashboard.read')
  async getAdminOverview(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Query() query: AdminListQueryDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    parseAdminListQuery(query, []);
    return this.getOverview.execute(principal, auditContext(request));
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
