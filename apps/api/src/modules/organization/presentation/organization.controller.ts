import { ParseContractUuidPipe } from '@shared/validation/parse-contract-uuid.pipe.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { CreateOrganizationDto } from './dtos/create-organization.dto.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import {
  OrganizationResponseDto,
  SwitchOrganizationResponseDto,
} from './dtos/organization-response.dto.js';
import { CreateOrganizationUseCase } from '@organization/application/use-cases/create-organization.use-case.js';
import {
  toOrganizationResponseDto,
  toSwitchOrganizationResponseDto,
} from './mappers/organization-response.mapper.js';
import * as AuthRequestTypes from '@shared/http/auth-request.types.js';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';
import { ListOrganizationsUseCase } from '@organization/application/use-cases/list-organizations.use-case.js';
import { ConfigureOrganizationUseCase } from '@organization/application/use-cases/configure-organization.use-case.js';
import { ConfigureOrganizationDto } from './dtos/configure-organization.dto.js';
import { SwitchOrganizationUseCase } from '@organization/application/use-cases/switch-organization.use-case.js';
import { SwitchOrganizationDto } from './dtos/switch-organization.dto.js';
import { DeactivateOrganizationUseCase } from '@organization/application/use-cases/deactivate-organization.use-case.js';

@Controller('organizations')
export class OrganizationController {
  constructor(
    private readonly createOrganizationUseCase: CreateOrganizationUseCase,
    private readonly listOrganizationsUseCase: ListOrganizationsUseCase,
    private readonly configureOrganizationUseCase: ConfigureOrganizationUseCase,
    private readonly switchOrganizationUseCase: SwitchOrganizationUseCase,
    private readonly deactivateOrganizationUseCase: DeactivateOrganizationUseCase,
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

  @Get()
  @UseGuards(JwtAuthGuard)
  async list(
    @CurrentUser() user: AuthRequestTypes.JwtAuthUser,
  ): Promise<OrganizationResponseDto[]> {
    const organizations = await this.listOrganizationsUseCase.execute(
      user.userId,
    );
    return organizations.map(toOrganizationResponseDto);
  }

  @Put(':organizationId')
  @UseGuards(JwtAuthGuard)
  async configure(
    @Param('organizationId', new ParseContractUuidPipe('Organization'))
    organizationId: string,
    @Body() dto: ConfigureOrganizationDto,
    @CurrentUser() user: AuthRequestTypes.JwtAuthUser,
  ): Promise<OrganizationResponseDto> {
    const actorMemberId = this.requireMemberContext(user);
    const updated = await this.configureOrganizationUseCase.execute({
      organizationId,
      actorMemberId,
      name: dto.name,
      timezone: dto.timezone,
      defaultCurrency: dto.defaultCurrency,
      allowNegativeStock: dto.allowNegativeStock,
    });
    return toOrganizationResponseDto(updated);
  }

  @Post('switch')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async switch(
    @Body() dto: SwitchOrganizationDto,
    @CurrentUser() user: AuthRequestTypes.JwtAuthUser,
  ): Promise<SwitchOrganizationResponseDto> {
    const result = await this.switchOrganizationUseCase.execute({
      userId: user.userId,
      organizationId: dto.organizationId,
      deviceId: dto.deviceId,
    });
    return toSwitchOrganizationResponseDto(result);
  }

  @Delete(':organizationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async deactivate(
    @Param('organizationId', new ParseContractUuidPipe('Organization'))
    organizationId: string,
    @CurrentUser() user: AuthRequestTypes.JwtAuthUser,
  ): Promise<void> {
    await this.deactivateOrganizationUseCase.execute({
      organizationId,
      actorMemberId: this.requireMemberContext(user),
    });
  }

  private requireMemberContext(user: AuthRequestTypes.JwtAuthUser): string {
    if (!user.memberId) {
      throw new UnauthorizedException(
        'An active organization context is required',
      );
    }
    return user.memberId;
  }
}
