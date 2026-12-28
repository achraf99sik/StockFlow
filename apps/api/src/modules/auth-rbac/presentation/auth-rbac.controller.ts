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
import { RegisterUseCase } from '@auth-rbac/application/use-cases/register.use-case.js';
import { RegisterDto } from './dtos/register.dto.js';
import type { RegisterResponseDto } from './dtos/register-response.dto.js';
import {
  toActiveSessionDto,
  toLoginResponseDto,
  toRefreshSessionResponseDto,
  toRegisterResponseDto,
} from './mappers/auth-response.mapper.js';
import { LogInUseCase } from '@auth-rbac/application/use-cases/log-in.use-case.js';
import { LogInDto } from './dtos/log-in.dto.js';
import type {
  LoginResponseDto,
  RefreshSessionResponseDto,
  ActiveSessionDto,
} from './dtos/auth-response.dto.js';
import { RefreshSessionUseCase } from '@auth-rbac/application/use-cases/refresh-session.use-case.js';
import { RefreshSessionDto } from './dtos/refresh-session.dto.js';
import { LogOutUseCase } from '@auth-rbac/application/use-cases/log-out.use-case.js';
import { LogOutDto } from './dtos/log-out.dto.js';
import { JwtAuthGuard } from '@auth-rbac/infrastructure/auth/jwt-auth.guard.js';
import { CurrentUser } from '@shared/http/current-user.decorator.js';
import type { JwtAuthUser } from '@shared/http/auth-request.types.js';
import { ManageActiveSessionsUseCase } from '@auth-rbac/application/use-cases/manage-active-sessions.use-case.js';
import { AcceptInvitationUseCase } from '@auth-rbac/application/use-cases/accept-invitation.use-case.js';
import { AcceptInvitationDto } from './dtos/accept-invitation.dto.js';
import { ManageRolesAndPermissionsUseCase } from '@auth-rbac/application/use-cases/manage-roles-and-permissions.use-case.js';
import {
  AssignRoleDto,
  SetRolePermissionsDto,
} from './dtos/manage-roles-and-permissions.dto.js';
import { RequestPasswordResetUseCase } from '@auth-rbac/application/use-cases/request-password-reset.use-case.js';
import { ResetPasswordUseCase } from '@auth-rbac/application/use-cases/reset-password.use-case.js';
import {
  RequestPasswordResetDto,
  ResetPasswordDto,
} from './dtos/password-reset.dto.js';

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
  async register(@Body() dto: RegisterDto): Promise<RegisterResponseDto> {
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
  async login(@Body() dto: LogInDto): Promise<LoginResponseDto> {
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
    @Body() dto: RefreshSessionDto,
  ): Promise<RefreshSessionResponseDto> {
    return toRefreshSessionResponseDto(
      await this.refreshSessionUseCase.execute({
        refreshToken: dto.refreshToken,
      }),
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Body() dto: LogOutDto): Promise<void> {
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
    @Param('sessionId', new ParseContractUuidPipe('Session')) sessionId: string,
  ): Promise<void> {
    await this.manageSessionsUseCase.revoke(user.userId, sessionId);
  }

  @Post('invitations/accept')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async acceptInvitation(
    @CurrentUser() user: JwtAuthUser,
    @Body() dto: AcceptInvitationDto,
  ): Promise<{ organizationId: string; memberId: string }> {
    const membership = await this.acceptInvitationUseCase.execute({
      token: dto.token,
      userId: user.userId,
    });
    return {
      organizationId: membership.organizationId,
      memberId: membership.memberId,
    };
  }

  @Post('members/:memberId/roles')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async assignRole(
    @CurrentUser() user: JwtAuthUser,
    @Param('memberId', new ParseContractUuidPipe('Member')) memberId: string,
    @Body() dto: AssignRoleDto,
  ): Promise<void> {
    const context = this.requireOrganizationContext(user);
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
    @Param('roleId', new ParseContractUuidPipe('Role')) roleId: string,
    @Body() dto: SetRolePermissionsDto,
  ): Promise<void> {
    const context = this.requireOrganizationContext(user);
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
    @Param('memberId', new ParseContractUuidPipe('Member')) memberId: string,
  ): Promise<void> {
    const context = this.requireOrganizationContext(user);
    await this.manageRolesUseCase.suspendMember({
      organizationId: context.organizationId,
      actorMemberId: context.memberId,
      memberId,
    });
  }

  @Post('password-reset/request')
  @HttpCode(HttpStatus.NO_CONTENT)
  async requestPasswordReset(
    @Body() dto: RequestPasswordResetDto,
  ): Promise<void> {
    await this.requestPasswordResetUseCase.execute({ email: dto.email });
  }

  @Post('password-reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    await this.resetPasswordUseCase.execute({
      token: dto.token,
      password: dto.password,
    });
  }

  private requireOrganizationContext(user: JwtAuthUser): {
    organizationId: string;
    memberId: string;
  } {
    if (!user.organizationId || !user.memberId) {
      throw new UnauthorizedException(
        'An active organization context is required',
      );
    }
    return {
      organizationId: user.organizationId,
      memberId: user.memberId,
    };
  }
}
