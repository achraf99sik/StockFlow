import { describe, expect, it, vi } from 'vitest';
import { LogInUseCase } from './log-in.use-case.js';
import type {
  AuthRbacRepositoryPort,
  AuthUserWithPasswordRecord,
  OrganizationMembershipRecord,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import type { PasswordHasherPort } from '@auth-rbac/domain/ports/password-hasher.port.js';
import type { AuthTokenServicePort } from '@auth-rbac/domain/ports/auth-token-service.port.js';

const user: AuthUserWithPasswordRecord = {
  id: 'user-id',
  email: 'operator@example.com',
  passwordHash: 'argon2-hash',
  firstName: 'Warehouse',
  lastName: 'Operator',
  emailVerifiedAt: null,
  isActive: true,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

const membership: OrganizationMembershipRecord = {
  organizationId: 'organization-id',
  memberId: 'member-id',
  roles: ['OPERATOR'],
  permissions: ['inventory.write'],
};

function createDependencies(
  memberships: OrganizationMembershipRecord[] = [membership],
) {
  const repository = {
    findUserForLogin: vi.fn(async () => user),
    findActiveMembershipsForUser: vi.fn(async () => memberships),
    generateRefreshSessionId: vi.fn(async () => 'session-id'),
    createRefreshSession: vi.fn(async () => undefined),
  } satisfies Pick<
    AuthRbacRepositoryPort,
    | 'findUserForLogin'
    | 'findActiveMembershipsForUser'
    | 'generateRefreshSessionId'
    | 'createRefreshSession'
  >;

  const passwordHasher = {
    hash: vi.fn(async () => 'refresh-token-hash'),
    verify: vi.fn(async () => true),
  } satisfies PasswordHasherPort;

  const tokenService = {
    issueAccessToken: vi.fn(() => 'access-token'),
    issueRefreshToken: vi.fn(() => 'refresh-token'),
    verifyRefreshToken: vi.fn(),
  } satisfies AuthTokenServicePort;

  return {
    useCase: new LogInUseCase(repository, passwordHasher, tokenService),
    repository,
    passwordHasher,
    tokenService,
  };
}

describe('LogInUseCase', () => {
  it('creates a refresh session for a selected organization', async () => {
    const dependencies = createDependencies();

    const result = await dependencies.useCase.execute({
      email: 'operator@example.com',
      password: 'correct-password',
      organizationId: membership.organizationId,
      deviceId: 'device-id',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
    expect(result.organizationId).toBe(membership.organizationId);
    expect(dependencies.repository.createRefreshSession).toHaveBeenCalledOnce();
    expect(dependencies.passwordHasher.hash).toHaveBeenCalledWith(
      'refresh-token',
    );
  });

  it('defers organization selection when multiple memberships exist', async () => {
    const secondMembership = {
      ...membership,
      organizationId: 'second-organization-id',
      memberId: 'second-member-id',
    };
    const dependencies = createDependencies([membership, secondMembership]);

    const result = await dependencies.useCase.execute({
      email: 'operator@example.com',
      password: 'correct-password',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBeUndefined();
    expect(result.organizationId).toBeUndefined();
    expect(result.memberships).toHaveLength(2);
    expect(dependencies.repository.createRefreshSession).not.toHaveBeenCalled();
  });

  it('does not create a refresh session without any membership', async () => {
    const dependencies = createDependencies([]);

    const result = await dependencies.useCase.execute({
      email: 'operator@example.com',
      password: 'correct-password',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBeUndefined();
    expect(result.memberships).toEqual([]);
    expect(dependencies.repository.createRefreshSession).not.toHaveBeenCalled();
  });

  it('rejects invalid credentials', async () => {
    const dependencies = createDependencies();
    dependencies.passwordHasher.verify.mockResolvedValue(false);

    await expect(
      dependencies.useCase.execute({
        email: 'operator@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
  });
});
