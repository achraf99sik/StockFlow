import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { CreateOrganizationDto } from './dtos/create-organization.dto.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import { OrganizationResponseDto } from './dtos/organization-response.dto.js';
import { CreateOrganizationUseCase } from '@organization/application/use-cases/create-organization.use-case.js';
import { toOrganizationResponseDto } from './mappers/organization-response.mapper.js';
import * as AuthRequestTypes from '@shared/http/auth-request.types.js';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';

@Controller('organizations')
export class OrganizationController {
  constructor(
    private readonly createOrganizationUseCase: CreateOrganizationUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  async create(
    @Body() dto: CreateOrganizationDto,
    @CurrentUser() user: AuthRequestTypes.JwtAuthUser,
  ): Promise<OrganizationResponseDto> {
    const created = await this.createOrganizationUseCase.execute({
      actorUserId: user.userId,
      name: dto.name,
      slug: dto.slug,
      timezone: dto.timezone,
      defaultCurrency: dto.defaultCurrency,
      allowNegativeStock: dto.allowNegativeStock,
    });

    return toOrganizationResponseDto(created);
  }
}