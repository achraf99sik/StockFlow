import { IsString, MaxLength, MinLength } from 'class-validator';

export class ImportProductsDto {
  @IsString({ message: 'CSV content must be text.' })
  @MinLength(1, { message: 'CSV content is required.' })
  @MaxLength(1_000_000, {
    message: 'CSV content must be 1,000,000 characters or fewer.',
  })
  csv!: string;
}
