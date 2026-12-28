import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import { IsUUID } from 'class-validator';
import { IsContractDateTime } from '@shared/validation/is-contract-date-time.decorator.js';

export class ExportReportsDto {
  @IsContractOptional()
  @IsUUID('all', { message: 'Warehouse must be a valid identifier.' })
  warehouseId?: string;

  @IsContractOptional()
  @IsContractDateTime({ message: 'From must be a valid date and time.' })
  from?: string;

  @IsContractOptional()
  @IsContractDateTime({ message: 'To must be a valid date and time.' })
  to?: string;
}
