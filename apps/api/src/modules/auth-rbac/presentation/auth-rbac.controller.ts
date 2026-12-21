import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { RegisterUseCase } from '@auth-rbac/application/use-cases/register.use-case.js';
import { RegisterDto } from './dtos/register.dto.js';
import type { RegisterResponseDto } from './dtos/register-response.dto.js';
import { toRegisterResponseDto } from './mappers/auth-response.mapper.js';

@Controller('auth')
export class AuthRbacController {
  constructor(private readonly registerUseCase: RegisterUseCase) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterDto): Promise<RegisterResponseDto> {
    const created = await this.registerUseCase.execute({
      email: dto.email,
      password: dto.password,
      firstName: dto.firstName,
      lastName: dto.lastName,
    });

    return toRegisterResponseDto(created);
  }
}