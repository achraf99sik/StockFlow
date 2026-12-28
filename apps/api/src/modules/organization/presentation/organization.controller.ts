import {
  ConfigureOrganizationRequestSchema,
  CreateOrganizationRequestSchema,
  SwitchOrganizationRequestSchema,
  type ConfigureOrganizationRequest,
  type CreateOrganizationRequest,
  type SwitchOrganizationRequest,
} from '@stockflow/contracts';
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ContractBody,
  ContractUuidParam,
} from '@shared/validation/contract-request.decorators.js';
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
import { SwitchOrganizationUseCase } from '@organization/application/use-cases/switch-organization.use-case.js';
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
    @ContractBody(CreateOrganizationRequestSchema)
    dto: CreateOrganizationRequest,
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
    @ContractUuidParam('organizationId', 'Organization')
    organizationId: string,
    @ContractBody(ConfigureOrganizationRequestSchema)
    dto: ConfigureOrganizationRequest,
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
    @ContractBody(SwitchOrganizationRequestSchema)
    dto: SwitchOrganizationRequest,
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
    @ContractUuidParam('organizationId', 'Organization')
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
