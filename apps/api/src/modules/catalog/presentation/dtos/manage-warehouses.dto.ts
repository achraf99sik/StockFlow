import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateWarehouseDto {
  @IsString({ message: 'Warehouse code must be text.' })
  @MinLength(1, { message: 'Warehouse code is required.' })
  @MaxLength(100, {
    message: 'Warehouse code must be 100 characters or fewer.',
  })
  code!: string;

  @IsString({ message: 'Warehouse name must be text.' })
  @MinLength(1, { message: 'Warehouse name is required.' })
  @MaxLength(200, {
    message: 'Warehouse name must be 200 characters or fewer.',
  })
  name!: string;

  @IsContractOptional()
  @IsString({ message: 'Description must be text.' })
  @MaxLength(2000, { message: 'Description must be 2000 characters or fewer.' })
  description?: string;
}

export class UpdateWarehouseDto {
  @IsContractOptional()
  @IsString({ message: 'Warehouse code must be text.' })
  @MinLength(1, { message: 'Warehouse code cannot be empty.' })
  @MaxLength(100, {
    message: 'Warehouse code must be 100 characters or fewer.',
  })
  code?: string;

  @IsContractOptional()
  @IsString({ message: 'Warehouse name must be text.' })
  @MinLength(1, { message: 'Warehouse name cannot be empty.' })
  @MaxLength(200, {
    message: 'Warehouse name must be 200 characters or fewer.',
  })
  name?: string;

  @IsContractOptional()
  @IsString({ message: 'Description must be text.' })
  @MaxLength(2000, { message: 'Description must be 2000 characters or fewer.' })
  description?: string;
}
