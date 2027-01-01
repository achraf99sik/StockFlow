import {
  AcceptInvitationRequestSchema,
  AssignRoleRequestSchema,
  LoginRequestSchema,
  RefreshRequestSchema,
  RegisterRequestSchema,
  RequestPasswordResetRequestSchema,
  ResetPasswordRequestSchema,
  SetRolePermissionsRequestSchema,
  type AcceptInvitationRequest,
  type AssignRoleRequest,
  type LoginRequest,
  type RefreshRequest,
  type RegisterRequest,
  type RequestPasswordResetRequest,
  type ResetPasswordRequest,
  type SetRolePermissionsRequest,
} from '@stockflow/contracts';
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ContractBody,
  ContractUuidParam,
} from '@shared/validation/contract-request.decorators.js';
import { RegisterUseCase } from '@auth-rbac/application/use-cases/register.use-case.js';
import type { RegisterResponseDto } from './dtos/register-response.dto.js';
import {
  toActiveSessionDto,
  toLoginResponseDto,
  toRefreshSessionResponseDto,
  toRegisterResponseDto,
} from './mappers/auth-response.mapper.js';
import { LogInUseCase } from '@auth-rbac/application/use-cases/log-in.use-case.js';
import type {
  LoginResponseDto,
  RefreshSessionResponseDto,
  ActiveSessionDto,
  OrganizationMemberSummaryDto,
  OrganizationRoleSummaryDto,
} from './dtos/auth-response.dto.js';
import { RefreshSessionUseCase } from '@auth-rbac/application/use-cases/refresh-session.use-case.js';
import { LogOutUseCase } from '@auth-rbac/application/use-cases/log-out.use-case.js';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import type { JwtAuthUser } from '@shared/http/auth-request.types.js';
import { requireOrganizationContext } from '@shared/http/organization-context.js';
import { ManageActiveSessionsUseCase } from '@auth-rbac/application/use-cases/manage-active-sessions.use-case.js';
import { AcceptInvitationUseCase } from '@auth-rbac/application/use-cases/accept-invitation.use-case.js';
import { ManageRolesAndPermissionsUseCase } from '@auth-rbac/application/use-cases/manage-roles-and-permissions.use-case.js';
import { RequestPasswordResetUseCase } from '@auth-rbac/application/use-cases/request-password-reset.use-case.js';
import { ResetPasswordUseCase } from '@auth-rbac/application/use-cases/reset-password.use-case.js';

@Controller('auth')
export class AuthRbacController {
  constructor(
    private readonly registerUseCase: RegisterUseCase,
    private readonly logInUseCase: LogInUseCase,
    private readonly refreshSessionUseCase: RefreshSessionUseCase,
    private readonly logOutUseCase: LogOutUseCase,
    private readonly manageSessionsUseCase: ManageActiveSessionsUseCase,
    private readonly acceptInvitationUseCase: AcceptInvitationUseCase,
    private readonly manageRolesUseCase: ManageRolesAndPermissionsUseCase,
    private readonly requestPasswordResetUseCase: RequestPasswordResetUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @ContractBody(RegisterRequestSchema) dto: RegisterRequest,
  ): Promise<RegisterResponseDto> {
    const created = await this.registerUseCase.execute({
      email: dto.email,
      password: dto.password,
      firstName: dto.firstName,
      lastName: dto.lastName,
    });

    return toRegisterResponseDto(created);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @ContractBody(LoginRequestSchema) dto: LoginRequest,
  ): Promise<LoginResponseDto> {
    return toLoginResponseDto(
      await this.logInUseCase.execute({
        email: dto.email,
        password: dto.password,
        organizationId: dto.organizationId,
        deviceId: dto.deviceId,
      }),
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @ContractBody(RefreshRequestSchema) dto: RefreshRequest,
  ): Promise<RefreshSessionResponseDto> {
    return toRefreshSessionResponseDto(
      await this.refreshSessionUseCase.execute({
        refreshToken: dto.refreshToken,
      }),
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @ContractBody(RefreshRequestSchema) dto: RefreshRequest,
  ): Promise<void> {
    await this.logOutUseCase.execute({ refreshToken: dto.refreshToken });
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard)
  async listSessions(
    @CurrentUser() user: JwtAuthUser,
  ): Promise<ActiveSessionDto[]> {
    const sessions = await this.manageSessionsUseCase.list(user.userId);
    return sessions.map(toActiveSessionDto);
  }

  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async revokeSession(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('sessionId', 'Session') sessionId: string,
  ): Promise<void> {
    await this.manageSessionsUseCase.revoke(user.userId, sessionId);
  }

  @Post('invitations/accept')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async acceptInvitation(
    @CurrentUser() user: JwtAuthUser,
    @ContractBody(AcceptInvitationRequestSchema)
    dto: AcceptInvitationRequest,
  ): Promise<{
    organizationId: string;
    organizationName: string;
    memberId: string;
    memberName: string;
  }> {
    const membership = await this.acceptInvitationUseCase.execute({
      token: dto.token,
      userId: user.userId,
    });
    return {
      organizationId: membership.organizationId,
      organizationName: membership.organizationName,
      memberId: membership.memberId,
      memberName: membership.memberName,
    };
  }

  @Get('members')
  @UseGuards(JwtAuthGuard)
  async listMembers(
    @CurrentUser() user: JwtAuthUser,
  ): Promise<OrganizationMemberSummaryDto[]> {
    const context = requireOrganizationContext(user);
    return this.manageRolesUseCase.listMembers({
      organizationId: context.organizationId,
      actorMemberId: context.memberId,
    });
  }

  @Get('roles')
  @UseGuards(JwtAuthGuard)
  async listRoles(
    @CurrentUser() user: JwtAuthUser,
  ): Promise<OrganizationRoleSummaryDto[]> {
    const context = requireOrganizationContext(user);
    return this.manageRolesUseCase.listRoles({
      organizationId: context.organizationId,
      actorMemberId: context.memberId,
    });
  }

  @Post('members/:memberId/roles')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async assignRole(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('memberId', 'Member') memberId: string,
    @ContractBody(AssignRoleRequestSchema) dto: AssignRoleRequest,
  ): Promise<void> {
    const context = requireOrganizationContext(user);
    await this.manageRolesUseCase.assignRole({
      organizationId: context.organizationId,
      actorMemberId: context.memberId,
      memberId,
      roleId: dto.roleId,
    });
  }

  @Put('roles/:roleId/permissions')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async setRolePermissions(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('roleId', 'Role') roleId: string,
    @ContractBody(SetRolePermissionsRequestSchema)
    dto: SetRolePermissionsRequest,
  ): Promise<void> {
    const context = requireOrganizationContext(user);
    await this.manageRolesUseCase.setRolePermissions({
      organizationId: context.organizationId,
      actorMemberId: context.memberId,
      roleId,
      permissionKeys: dto.permissionKeys,
    });
  }

  @Post('members/:memberId/suspend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async suspendMember(
    @CurrentUser() user: JwtAuthUser,
    @ContractUuidParam('memberId', 'Member') memberId: string,
  ): Promise<void> {
    const context = requireOrganizationContext(user);
    await this.manageRolesUseCase.suspendMember({
      organizationId: context.organizationId,
      actorMemberId: context.memberId,
      memberId,
    });
  }

  @Post('password-reset/request')
  @HttpCode(HttpStatus.NO_CONTENT)
  async requestPasswordReset(
    @ContractBody(RequestPasswordResetRequestSchema)
    dto: RequestPasswordResetRequest,
  ): Promise<void> {
    await this.requestPasswordResetUseCase.execute({ email: dto.email });
  }

  @Post('password-reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resetPassword(
    @ContractBody(ResetPasswordRequestSchema) dto: ResetPasswordRequest,
  ): Promise<void> {
    await this.resetPasswordUseCase.execute({
      token: dto.token,
      password: dto.password,
    });
  }
}
