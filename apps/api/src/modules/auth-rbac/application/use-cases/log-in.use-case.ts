import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
  type AuthUserRecord,
  type OrganizationMembershipRecord,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import {
  AUTH_TOKEN_SERVICE_PORT,
  type AuthTokenServicePort,
} from '@auth-rbac/domain/ports/auth-token-service.port.js';
import {
  PASSWORD_HASHER_PORT,
  type PasswordHasherPort,
} from '@auth-rbac/domain/ports/password-hasher.port.js';
import { InvalidCredentialsError } from '@auth-rbac/domain/errors/invalid-credentials.error.js';
import { AuthOrganizationRequiredError } from '@auth-rbac/domain/errors/auth-domain.errors.js';
import { EmailAddress } from '@auth-rbac/domain/value-objects/email-address.vo.js';

export interface LogInInput {
  email: string;
  password: string;
  organizationId?: string;
  deviceId?: string;
}

export interface LogInResult {
  accessToken: string;
  refreshToken?: string;
  accessExpiresIn: number;
  user: AuthUserRecord;
  memberships: OrganizationMembershipRecord[];
  organizationId?: string;
  memberId?: string;
  roles?: string[];
}

const DEFAULT_REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;
const DEFAULT_ACCESS_TTL_SECONDS = 15 * 60;

function refreshTtlSeconds(): number {
  const raw = process.env.JWT_REFRESH_TTL_SECONDS;
  if (!raw) return DEFAULT_REFRESH_TTL_SECONDS;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error('JWT_REFRESH_TTL_SECONDS must be a positive integer');
  }
  return parsed;
}

function accessTtlSeconds(): number {
  const raw = process.env.JWT_ACCESS_TTL_SECONDS;
  if (!raw) return DEFAULT_ACCESS_TTL_SECONDS;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error('JWT_ACCESS_TTL_SECONDS must be a positive integer');
  }
  return parsed;
}

@Injectable()
export class LogInUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      | 'findUserForLogin'
      | 'findActiveMembershipsForUser'
      | 'createRefreshSession'
    >,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(AUTH_TOKEN_SERVICE_PORT)
    private readonly tokenService: AuthTokenServicePort,
  ) {}

  async execute(input: LogInInput): Promise<LogInResult> {
    const email = EmailAddress.create(input.email);
    const user = await this.authRepository.findUserForLogin(email.value);

    if (
      !user ||
      !user.isActive ||
      !(await this.passwordHasher.verify(input.password, user.passwordHash))
    ) {
      throw new InvalidCredentialsError();
    }

    const memberships = await this.authRepository.findActiveMembershipsForUser(
      user.id,
    );
    let membership: OrganizationMembershipRecord | undefined;

    if (input.organizationId) {
      membership = memberships.find(
        (candidate) => candidate.organizationId === input.organizationId,
      );
      if (!membership) {
        throw new InvalidCredentialsError();
      }
    } else if (memberships.length === 1) {
      membership = memberships[0];
    } else if (memberships.length > 1) {
      throw new AuthOrganizationRequiredError(
        memberships.map((candidate) => candidate.organizationId),
      );
    }

    const accessToken = this.tokenService.issueAccessToken({
      userId: user.id,
      organizationId: membership?.organizationId,
      memberId: membership?.memberId,
      roles: membership?.roles,
    });

    let refreshToken: string | undefined;
    if (membership) {
      const sessionId = randomUUID();
      refreshToken = this.tokenService.issueRefreshToken({
        userId: user.id,
        sessionId,
        organizationId: membership.organizationId,
        deviceId: input.deviceId,
      });
      const tokenHash = await this.passwordHasher.hash(refreshToken);
      await this.authRepository.createRefreshSession({
        id: sessionId,
        organizationId: membership.organizationId,
        userId: user.id,
        deviceId: input.deviceId,
        tokenHash,
        expiresAt: new Date(Date.now() + refreshTtlSeconds() * 1000),
      });
    }

    const { passwordHash: _passwordHash, ...publicUser } = user;
    return {
      accessToken,
      refreshToken,
      accessExpiresIn: accessTtlSeconds(),
      user: publicUser,
      memberships,
      organizationId: membership?.organizationId,
      memberId: membership?.memberId,
      roles: membership?.roles,
    };
  }
}
