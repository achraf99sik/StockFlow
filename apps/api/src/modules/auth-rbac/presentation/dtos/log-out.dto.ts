import { IsString, MinLength } from 'class-validator';

export class LogOutDto {
  @IsString()
  @MinLength(1)
  refreshToken!: string;
}
