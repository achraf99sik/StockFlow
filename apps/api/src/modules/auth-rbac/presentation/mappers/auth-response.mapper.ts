import type { AuthUserRecord } from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { RegisterResponseDto } from '../dtos/register-response.dto.js';
import type {
  ActiveRefreshSessionRecord,
  OrganizationMembershipRecord,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import type {
  AuthUserDto,
  ActiveSessionDto,
  LoginResponseDto,
  OrganizationMembershipDto,
  RefreshSessionResponseDto,
} from '../dtos/auth-response.dto.js';
import type { LogInResult } from '@auth-rbac/application/use-cases/log-in.use-case.js';
import type { RefreshSessionResult } from '@auth-rbac/application/use-cases/refresh-session.use-case.js';

export function toRegisterResponseDto(
  user: AuthUserRecord,
): RegisterResponseDto {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    emailVerified: user.emailVerifiedAt !== null,
    createdAt: user.createdAt.toISOString(),
  };
}

function toAuthUserDto(user: AuthUserRecord): AuthUserDto {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    emailVerified: user.emailVerifiedAt !== null,
    createdAt: user.createdAt.toISOString(),
  };
}

function toMembershipDto(
  membership: OrganizationMembershipRecord,
): OrganizationMembershipDto {
  return {
    organizationId: membership.organizationId,
    memberId: membership.memberId,
    roles: membership.roles,
    permissions: membership.permissions,
  };
}

export function toLoginResponseDto(result: LogInResult): LoginResponseDto {
  return {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    accessExpiresIn: result.accessExpiresIn,
    user: toAuthUserDto(result.user),
    memberships: result.memberships.map(toMembershipDto),
    organizationId: result.organizationId,
    memberId: result.memberId,
    roles: result.roles,
  };
}

export function toRefreshSessionResponseDto(
  result: RefreshSessionResult,
): RefreshSessionResponseDto {
  return {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    accessExpiresIn: result.accessExpiresIn,
  };
}

export function toActiveSessionDto(
  session: ActiveRefreshSessionRecord,
): ActiveSessionDto {
  return {
    id: session.id,
    organizationId: session.organizationId,
    organizationName: session.organizationName,
    deviceId: session.deviceId,
    deviceName: session.deviceName,
    expiresAt: session.expiresAt.toISOString(),
    createdAt: session.createdAt.toISOString(),
    lastUsedAt: session.lastUsedAt?.toISOString() ?? null,
  };
}
