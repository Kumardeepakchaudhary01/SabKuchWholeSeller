import { Body, Controller, Get, Inject, Patch, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';

import {
  REQUEST_CONTEXT_KEY,
  type RequestContext,
} from '../../../common/request-context/request-context';
import { CurrentPrincipal } from '../../identity/presentation/current-principal.decorator';
import { RequirePermissions } from '../../identity/presentation/auth.decorators';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import {
  CreateBankChangeRequestUseCase,
  GetSellerOnboardingUseCase,
  SubmitSellerOnboardingUseCase,
  UpdateSellerOnboardingUseCase,
} from '../application/seller-onboarding.use-cases';
import { EmptyQueryDto } from './seller.dto';
import { BankChangeRequestDto, SubmitOnboardingDto, UpdateOnboardingDto } from './onboarding.dto';

@Controller('sellers')
export class SellerOnboardingController {
  constructor(
    @Inject(GetSellerOnboardingUseCase) private readonly getOnboarding: GetSellerOnboardingUseCase,
    @Inject(UpdateSellerOnboardingUseCase)
    private readonly updateOnboarding: UpdateSellerOnboardingUseCase,
    @Inject(SubmitSellerOnboardingUseCase)
    private readonly submitOnboarding: SubmitSellerOnboardingUseCase,
    @Inject(CreateBankChangeRequestUseCase)
    private readonly createBankChange: CreateBankChangeRequestUseCase,
  ) {}

  @Get('me/onboarding')
  @RequirePermissions('seller.onboarding.read')
  async get(@CurrentPrincipal() principal: RequestPrincipal, @Query() _query: EmptyQueryDto) {
    return this.getOnboarding.execute(principal);
  }

  @Patch('me/onboarding')
  @RequirePermissions('seller.onboarding.update')
  async update(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Body() body: UpdateOnboardingDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.updateOnboarding.execute(principal, body, auditContext(request));
  }

  @Post('me/onboarding/submit')
  @RequirePermissions('seller.onboarding.submit')
  async submit(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Body() body: SubmitOnboardingDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.submitOnboarding.execute(principal, body.version, auditContext(request));
  }

  @Post('me/bank-change-requests')
  @RequirePermissions('seller.onboarding.update')
  async bankChange(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Body() body: BankChangeRequestDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.createBankChange.execute(principal, body, auditContext(request));
  }
}

function auditContext(request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext }) {
  return {
    requestId: request[REQUEST_CONTEXT_KEY]?.requestId ?? 'unknown',
    correlationId: request[REQUEST_CONTEXT_KEY]?.correlationId ?? 'unknown',
    traceId: request[REQUEST_CONTEXT_KEY]?.traceId ?? 'unknown',
  };
}
