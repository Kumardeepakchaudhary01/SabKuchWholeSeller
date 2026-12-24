import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, MaxLength, Min, MinLength } from 'class-validator';

export class ReviewDecisionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  reasonCode!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  sellerVisibleMessage?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  internalNote?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  version!: number;
}

export class DocumentViewDto {
  @IsUUID()
  sellerId!: string;
}

export class EmptyQueryDto {}
