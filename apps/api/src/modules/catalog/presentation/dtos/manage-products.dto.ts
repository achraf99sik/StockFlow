import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ProductUnit } from '@prisma/types/enums.js';
import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';

export class CreateProductDto {
  @IsContractOptional()
  @IsUUID('all', { message: 'Category must be a valid identifier.' })
  categoryId?: string;

  @IsString({ message: 'SKU must be text.' })
  @MinLength(1, { message: 'SKU is required.' })
  @MaxLength(100, { message: 'SKU must be 100 characters or fewer.' })
  sku!: string;

  @IsString({ message: 'Product name must be text.' })
  @MinLength(1, { message: 'Product name is required.' })
  @MaxLength(200, { message: 'Product name must be 200 characters or fewer.' })
  name!: string;

  @IsContractOptional()
  @IsString({ message: 'Description must be text.' })
  @MaxLength(2000, { message: 'Description must be 2000 characters or fewer.' })
  description?: string;

  @IsEnum(ProductUnit, { message: 'Choose a valid unit of measure.' })
  unit!: ProductUnit;

  @IsContractOptional()
  @IsNumber({}, { message: 'Reorder level must be a number.' })
  @Min(0, { message: 'Reorder level cannot be negative.' })
  reorderLevel?: number;

  @IsContractOptional()
  @IsNumber({}, { message: 'Unit cost must be a number.' })
  @Min(0, { message: 'Unit cost cannot be negative.' })
  unitCost?: number;

  @IsContractOptional()
  @IsBoolean({ message: 'Active status must be true or false.' })
  isActive?: boolean;
}

export class UpdateProductDto {
  @IsOptional()
  @IsUUID('all', { message: 'Category must be a valid identifier.' })
  categoryId?: string | null;

  @IsContractOptional()
  @IsString({ message: 'SKU must be text.' })
  @MinLength(1, { message: 'SKU cannot be empty.' })
  @MaxLength(100, { message: 'SKU must be 100 characters or fewer.' })
  sku?: string;

  @IsContractOptional()
  @IsString({ message: 'Product name must be text.' })
  @MinLength(1, { message: 'Product name cannot be empty.' })
  @MaxLength(200, { message: 'Product name must be 200 characters or fewer.' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'Description must be text.' })
  @MaxLength(2000, { message: 'Description must be 2000 characters or fewer.' })
  description?: string | null;

  @IsContractOptional()
  @IsEnum(ProductUnit, { message: 'Choose a valid unit of measure.' })
  unit?: ProductUnit;

  @IsOptional()
  @IsNumber({}, { message: 'Reorder level must be a number.' })
  @Min(0, { message: 'Reorder level cannot be negative.' })
  reorderLevel?: number | null;

  @IsOptional()
  @IsNumber({}, { message: 'Unit cost must be a number.' })
  @Min(0, { message: 'Unit cost cannot be negative.' })
  unitCost?: number | null;

  @IsContractOptional()
  @IsBoolean({ message: 'Active status must be true or false.' })
  isActive?: boolean;
}
