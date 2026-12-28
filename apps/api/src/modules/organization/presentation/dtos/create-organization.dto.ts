import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import {
  IsBoolean,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateOrganizationDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Name must be text.' })
  @MinLength(2, { message: 'Name must be at least 2 characters.' })
  @MaxLength(120, { message: 'Name must be 120 characters or fewer.' })
  name!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Slug must be text.' })
  @MinLength(2, {
    message: 'Slug must be at least 2 characters.',
  })
  @MaxLength(64, {
    message: 'Slug must be 64 characters or fewer.',
  })
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message:
      'Use lowercase letters, numbers, and single hyphens only (for example my-org).',
  })
  slug!: string;

  @IsContractOptional()
  @IsString({ message: 'Timezone must be text.' })
  @MaxLength(64, { message: 'Timezone must be 64 characters or fewer.' })
  timezone?: string;

  @IsContractOptional()
  @IsString({ message: 'Currency must be text.' })
  @Matches(/^[A-Z]{3}$/, {
    message: 'Use a 3-letter currency code (for example USD or MAD).',
  })
  defaultCurrency?: string;

  @IsContractOptional()
  @IsBoolean({ message: 'Allow negative stock must be true or false.' })
  allowNegativeStock?: boolean;
}
