import { describe, expect, it, vi } from 'vitest';
import { SwitchOrganizationUseCase } from './switch-organization.use-case.js';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import type { OrganizationRepositoryPort } from '@organization/domain/ports/organization.repository.port.js';
import type { AuthRbacRepositoryPort } from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import type { AuthTokenServicePort } from '@auth-rbac/domain/ports/auth-token-service.port.js';
import type { PasswordHasherPort } from '@auth-rbac/domain/ports/password-hasher.port.js';

describe('SwitchOrganizationUseCase', () => {
  it('issues an access token for an active organization membership', async () => {
    const organization = Organization.create({
      id: 'organization-id',
      name: 'Organization',
      slug: 'organization',
      timezone: 'Africa/Casablanca',
      defaultCurrency: 'MAD',
      allowNegativeStock: false,
    });
    const repository = {
      findById: vi.fn(async () => organization),
    } satisfies Pick<OrganizationRepositoryPort, 'findById'>;
    const authRepository = {
      findActiveMembership: vi.fn(async () => ({
        organizationId: 'organization-id',
        memberId: 'member-id',
        roles: ['MANAGER'],
        permissions: ['inventory.read'],
      })),
      generateRefreshSessionId: vi.fn(async () => 'session-id'),
      createRefreshSession: vi.fn(async () => undefined),
    } satisfies Pick<
      AuthRbacRepositoryPort,
      | 'findActiveMembership'
      | 'generateRefreshSessionId'
      | 'createRefreshSession'
    >;
    const tokenService = {
      issueAccessToken: vi.fn(() => 'access-token'),
      issueRefreshToken: vi.fn(() => 'refresh-token'),
      verifyRefreshToken: vi.fn(),
    } satisfies AuthTokenServicePort;
    const passwordHasher = {
      hash: vi.fn(async () => 'refresh-token-hash'),
      verify: vi.fn(async () => true),
    } satisfies PasswordHasherPort;
    const useCase = new SwitchOrganizationUseCase(
      repository,
      authRepository,
      tokenService,
      passwordHasher,
    );

    const result = await useCase.execute({
      userId: 'user-id',
      organizationId: 'organization-id',
      deviceId: 'device-id',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
    expect(result.accessExpiresIn).toBeGreaterThan(0);
    expect(result.organization).toBe(organization);
    expect(tokenService.issueAccessToken).toHaveBeenCalledWith({
      userId: 'user-id',
      organizationId: 'organization-id',
      memberId: 'member-id',
      roles: ['MANAGER'],
    });
    expect(tokenService.issueRefreshToken).toHaveBeenCalledWith({
      userId: 'user-id',
      sessionId: 'session-id',
      organizationId: 'organization-id',
      deviceId: 'device-id',
    });
    expect(passwordHasher.hash).toHaveBeenCalledWith('refresh-token');
    expect(authRepository.createRefreshSession).toHaveBeenCalledWith({
      id: 'session-id',
      organizationId: 'organization-id',
      userId: 'user-id',
      deviceId: 'device-id',
      tokenHash: 'refresh-token-hash',
      expiresAt: expect.any(Date),
    });
  });
});
