import { Body, Controller, Get, Inject, Param, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';

import {
  REQUEST_CONTEXT_KEY,
  type RequestContext,
} from '../../../common/request-context/request-context';
import { CurrentPrincipal } from '../../identity/presentation/current-principal.decorator';
import { AdminOnly, RequirePermissions } from '../../identity/presentation/auth.decorators';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import { CreateDocumentViewUrlUseCase } from '../../document/application/document-upload.use-cases';
import {
  GetAdminSellerUseCase,
  ListAdminSellersUseCase,
  ReviewSellerUseCase,
} from '../application/admin-review.use-cases';
import { DocumentViewDto, EmptyQueryDto, ReviewDecisionDto } from './admin-review.dto';

@Controller('admin')
@AdminOnly()
export class AdminReviewController {
  constructor(
    @Inject(ListAdminSellersUseCase) private readonly listSellers: ListAdminSellersUseCase,
    @Inject(GetAdminSellerUseCase) private readonly getSeller: GetAdminSellerUseCase,
    @Inject(ReviewSellerUseCase) private readonly reviewSeller: ReviewSellerUseCase,
    @Inject(CreateDocumentViewUrlUseCase)
    private readonly viewDocument: CreateDocumentViewUrlUseCase,
  ) {}

  @Get('sellers')
  @RequirePermissions('seller.read')
  async list(@CurrentPrincipal() principal: RequestPrincipal, @Query() _query: EmptyQueryDto) {
    return this.listSellers.execute(principal);
  }

  @Get('sellers/:sellerId')
  @RequirePermissions('compliance.case.read')
  async detail(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('sellerId') sellerId: string,
    @Query() _query: EmptyQueryDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.getSeller.execute(principal, sellerId, auditContext(request));
  }

  @Post('sellers/:sellerId/review/start')
  @RequirePermissions('admin.seller.review')
  async start(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('sellerId') sellerId: string,
    @Body() body: ReviewDecisionDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.reviewSeller.execute(
      principal,
      sellerId,
      'START_REVIEW',
      body,
      auditContext(request),
    );
  }

  @Post('sellers/:sellerId/review/approve')
  @RequirePermissions('compliance.case.update')
  async approve(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('sellerId') sellerId: string,
    @Body() body: ReviewDecisionDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.reviewSeller.execute(principal, sellerId, 'APPROVE', body, auditContext(request));
  }

  @Post('sellers/:sellerId/review/reject')
  @RequirePermissions('compliance.case.update')
  async reject(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('sellerId') sellerId: string,
    @Body() body: ReviewDecisionDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.reviewSeller.execute(principal, sellerId, 'REJECT', body, auditContext(request));
  }

  @Post('sellers/:sellerId/review/request-correction')
  @RequirePermissions('compliance.case.update')
  async correct(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('sellerId') sellerId: string,
    @Body() body: ReviewDecisionDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.reviewSeller.execute(
      principal,
      sellerId,
      'REQUEST_CORRECTION',
      body,
      auditContext(request),
    );
  }

  @Post('sellers/:sellerId/block')
  @RequirePermissions('compliance.case.update')
  async block(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('sellerId') sellerId: string,
    @Body() body: ReviewDecisionDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.reviewSeller.execute(principal, sellerId, 'BLOCK', body, auditContext(request));
  }

  @Post('documents/:documentId/view-url')
  @RequirePermissions('document.view')
  async view(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('documentId') documentId: string,
    @Body() body: DocumentViewDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.viewDocument.execute(principal, documentId, body.sellerId, auditContext(request));
  }
}

function auditContext(request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext }) {
  return {
    requestId: request[REQUEST_CONTEXT_KEY]?.requestId ?? 'unknown',
    correlationId: request[REQUEST_CONTEXT_KEY]?.correlationId ?? 'unknown',
    traceId: request[REQUEST_CONTEXT_KEY]?.traceId ?? 'unknown',
  };
}
