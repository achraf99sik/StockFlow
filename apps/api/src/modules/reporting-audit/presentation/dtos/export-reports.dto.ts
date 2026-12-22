import {
  IsDateString,
  IsOptional,
  IsUUID,
} from 'class-validator';

export class ExportReportsDto {
  @IsOptional()
  @IsUUID()
  warehouseId?: string;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}