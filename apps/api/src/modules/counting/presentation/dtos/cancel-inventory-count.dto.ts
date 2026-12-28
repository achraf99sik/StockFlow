import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { IsString, MaxLength } from 'class-validator';

export class CancelInventoryCountDto {
  @IsContractOptional()
  @IsString({ message: 'Reason must be text.' })
  @MaxLength(2000, { message: 'Reason must be 2000 characters or fewer.' })
  reason?: string;
}
