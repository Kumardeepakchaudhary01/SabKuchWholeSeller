import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { PROVISIONAL_MAX_BYTES } from '../domain/file-validation';

export class CreateUploadSessionDto {
  @IsIn([
    'GST_CERTIFICATE',
    'PAN_CARD',
    'FSSAI_CERTIFICATE',
    'BANK_PROOF',
    'BUSINESS_PROOF',
    'ADDRESS_PROOF',
    'OTHER',
  ])
  documentType!:
    | 'GST_CERTIFICATE'
    | 'PAN_CARD'
    | 'FSSAI_CERTIFICATE'
    | 'BANK_PROOF'
    | 'BUSINESS_PROOF'
    | 'ADDRESS_PROOF'
    | 'OTHER';

  @IsString()
  @MinLength(1)
  @MaxLength(180)
  originalFilename!: string;

  @IsIn(['application/pdf', 'image/jpeg', 'image/png'])
  declaredMime!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PROVISIONAL_MAX_BYTES)
  declaredSizeBytes!: number;

  @IsString()
  @Matches(/^[a-fA-F0-9]{64}$/)
  declaredChecksumSha256!: string;

  @IsOptional()
  @IsUUID()
  replacesDocumentId?: string;
}

export class EmptyQueryDto {}
