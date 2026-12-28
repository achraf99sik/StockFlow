import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  CATALOG_AVAILABILITIES,
  type CatalogAvailability,
} from '@catalog/domain/ports/catalog.repository.port.js';

export class SearchProductsDto {
  @IsContractOptional()
  @IsString({ message: 'Search query must be text.' })
  @MaxLength(200, {
    message: 'Search query must be 200 characters or fewer.',
  })
  query?: string;

  @IsContractOptional()
  @IsUUID('all', { message: 'Category must be a valid identifier.' })
  categoryId?: string;

  @IsContractOptional()
  @IsIn(CATALOG_AVAILABILITIES, {
    message: 'Choose ACTIVE, ARCHIVED, or ALL.',
  })
  availability?: CatalogAvailability;

  @IsContractOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page must be a whole number.' })
  @Min(1, { message: 'Page must be at least 1.' })
  page?: number;

  @IsContractOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be a whole number.' })
  @Min(1, { message: 'Limit must be at least 1.' })
  @Max(100, { message: 'Limit must be at most 100.' })
  limit?: number;
}
