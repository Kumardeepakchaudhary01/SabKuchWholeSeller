import { Body, Controller, Get, Inject, Param, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';

import {
  REQUEST_CONTEXT_KEY,
  type RequestContext,
} from '../../../common/request-context/request-context';
import { CurrentPrincipal } from '../../identity/presentation/current-principal.decorator';
import { RequirePermissions } from '../../identity/presentation/auth.decorators';
import type { RequestPrincipal } from '../../identity/domain/identity.types';
import {
  CompleteUploadUseCase,
  CreateUploadSessionUseCase,
  GetUploadStatusUseCase,
} from '../application/document-upload.use-cases';
import { CreateUploadSessionDto, EmptyQueryDto } from './document.dto';

@Controller('uploads')
export class DocumentController {
  constructor(
    @Inject(CreateUploadSessionUseCase) private readonly createSession: CreateUploadSessionUseCase,
    @Inject(CompleteUploadUseCase) private readonly completeUpload: CompleteUploadUseCase,
    @Inject(GetUploadStatusUseCase) private readonly getStatus: GetUploadStatusUseCase,
  ) {}

  @Post()
  @RequirePermissions('seller.document.upload')
  async create(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Body() body: CreateUploadSessionDto,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.createSession.execute(principal, body, auditContext(request));
  }

  @Post(':uploadId/complete')
  @RequirePermissions('seller.document.upload')
  async complete(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('uploadId') uploadId: string,
    @Req() request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext },
  ) {
    return this.completeUpload.execute(principal, uploadId, auditContext(request));
  }

  @Get(':uploadId')
  @RequirePermissions('seller.document.read')
  async status(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('uploadId') uploadId: string,
    @Query() _query: EmptyQueryDto,
  ) {
    return this.getStatus.execute(principal, uploadId);
  }
}

function auditContext(request: Request & { [REQUEST_CONTEXT_KEY]?: RequestContext }) {
  return {
    requestId: request[REQUEST_CONTEXT_KEY]?.requestId ?? 'unknown',
    correlationId: request[REQUEST_CONTEXT_KEY]?.correlationId ?? 'unknown',
    traceId: request[REQUEST_CONTEXT_KEY]?.traceId ?? 'unknown',
  };
}
