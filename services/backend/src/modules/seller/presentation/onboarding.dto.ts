import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

export class UpdateOnboardingDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(180)
  legalName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(180)
  tradeName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  entityType?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  contactName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9A-Z]{15}$/)
  gstin?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{5}[0-9]{4}[A-Z]$/)
  pan?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  fssaiNumber?: string;

  @IsOptional()
  @IsString()
  fssaiExpiresOn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  registeredAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  pickupAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  agreementsVersion?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  version!: number;
}

export class SubmitOnboardingDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  version!: number;
}

export class BankChangeRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  accountHolderName!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  bankName!: string;

  @IsString()
  @Matches(/^[0-9]{9,18}$/)
  accountNumber!: string;

  @IsString()
  @Matches(/^[A-Z]{4}0[A-Z0-9]{6}$/)
  ifsc!: string;
}
