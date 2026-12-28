import { IsContractOptional } from '@shared/validation/is-contract-optional.decorator.js';
import {
  IsEmail,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class LogInDto {
  @IsEmail({}, { message: 'Enter a valid email address.' })
  @MaxLength(255, { message: 'Email must be 255 characters or fewer.' })
  email!: string;

  @IsString({ message: 'Password must be text.' })
  @MinLength(8, { message: 'Password must be at least 8 characters.' })
  @MaxLength(128, { message: 'Password must be 128 characters or fewer.' })
  password!: string;

  @IsContractOptional()
  @IsUUID('all', { message: 'Organization must be a valid identifier.' })
  organizationId?: string;

  @IsContractOptional()
  @IsUUID('all', { message: 'Device must be a valid identifier.' })
  deviceId?: string;
}
