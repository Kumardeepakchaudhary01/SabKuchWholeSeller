import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class EmptyQueryDto {}

export class UpdateBuyerProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  displayName?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  version!: number;
}
