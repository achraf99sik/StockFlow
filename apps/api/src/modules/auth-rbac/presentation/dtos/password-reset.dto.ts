import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class RequestPasswordResetDto {
  @IsEmail({}, { message: 'Enter a valid email address.' })
  @MaxLength(255, { message: 'Email must be 255 characters or fewer.' })
  email!: string;
}

export class ResetPasswordDto {
  @IsString({ message: 'Reset token must be text.' })
  @MinLength(1, { message: 'Reset token is required.' })
  token!: string;

  @IsString({ message: 'Password must be text.' })
  @MinLength(8, { message: 'Password must be at least 8 characters.' })
  @MaxLength(128, { message: 'Password must be 128 characters or fewer.' })
  password!: string;
}
