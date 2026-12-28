import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateBarcodeDto {
  @IsString({ message: 'Barcode must be text.' })
  @MinLength(1, { message: 'Barcode is required.' })
  @MaxLength(255, { message: 'Barcode must be 255 characters or fewer.' })
  barcode!: string;
}
