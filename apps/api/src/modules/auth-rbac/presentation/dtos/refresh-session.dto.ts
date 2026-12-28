import { IsString, MinLength } from 'class-validator';

export class RefreshSessionDto {
  @IsString({ message: 'Refresh token must be text.' })
  @MinLength(1, { message: 'Refresh token is required.' })
  refreshToken!: string;
}
