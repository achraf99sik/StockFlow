import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Enter a valid email address.' })
  @MaxLength(255, { message: 'Email must be 255 characters or fewer.' })
  email!: string;

  @IsString({ message: 'Password must be text.' })
  @MinLength(8, { message: 'Password must be at least 8 characters.' })
  @MaxLength(128, { message: 'Password must be 128 characters or fewer.' })
  password!: string;

  @IsString({ message: 'First name must be text.' })
  @MinLength(1, { message: 'First name is required.' })
  @MaxLength(80, { message: 'First name must be 80 characters or fewer.' })
  firstName!: string;

  @IsString({ message: 'Last name must be text.' })
  @MinLength(1, { message: 'Last name is required.' })
  @MaxLength(80, { message: 'Last name must be 80 characters or fewer.' })
  lastName!: string;
}
