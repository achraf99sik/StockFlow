import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateCategoryDto {
  @IsString({ message: 'Category name must be text.' })
  @MinLength(1, { message: 'Category name is required.' })
  @MaxLength(200, { message: 'Category name must be 200 characters or fewer.' })
  name!: string;

  @IsContractOptional()
  @IsString({ message: 'Description must be text.' })
  @MaxLength(2000, { message: 'Description must be 2000 characters or fewer.' })
  description?: string;
}

export class UpdateCategoryDto {
  @IsContractOptional()
  @IsString({ message: 'Category name must be text.' })
  @MinLength(1, { message: 'Category name cannot be empty.' })
  @MaxLength(200, { message: 'Category name must be 200 characters or fewer.' })
  name?: string;

  @IsContractOptional()
  @IsString({ message: 'Description must be text.' })
  @MaxLength(2000, { message: 'Description must be 2000 characters or fewer.' })
  description?: string;
}
