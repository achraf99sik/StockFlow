import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { IsNumber, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export class RecordPhysicalQuantitiesDto {
  @IsUUID('all', { message: 'Count item must be a valid identifier.' })
  itemId!: string;

  @IsNumber({}, { message: 'Counted quantity must be a number.' })
  @Min(0, { message: 'Counted quantity cannot be negative.' })
  countedQuantity!: number;

  @IsContractOptional()
  @IsString({ message: 'Notes must be text.' })
  @MaxLength(2000, { message: 'Notes must be 2000 characters or fewer.' })
  notes?: string;
}
