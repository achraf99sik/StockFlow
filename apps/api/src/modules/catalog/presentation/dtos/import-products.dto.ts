import { IsString, MaxLength, MinLength } from 'class-validator';

export class ImportProductsDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1_000_000)
  csv!: string;
}
