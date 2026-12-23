import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

export class EmptyQueryDto {}

export class AdminListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  pageSize?: number;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{8,128}$/)
  cursor?: string;

  @IsOptional()
  @IsString()
  sort?: string;
}
