import { describe, expect, it, vi } from 'vitest';
import { SwitchOrganizationUseCase } from './switch-organization.use-case.js';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import type { OrganizationRepositoryPort } from '@organization/domain/ports/organization.repository.port.js';
import type { AuthRbacRepositoryPort } from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import type { AuthTokenServicePort } from '@auth-rbac/domain/ports/auth-token-service.port.js';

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
    } satisfies Pick<AuthRbacRepositoryPort, 'findActiveMembership'>;
    const tokenService = {
      issueAccessToken: vi.fn(() => 'access-token'),
      issueRefreshToken: vi.fn(),
      verifyRefreshToken: vi.fn(),
    } satisfies AuthTokenServicePort;
    const useCase = new SwitchOrganizationUseCase(
      repository,
      authRepository,
      tokenService,
    );

    const result = await useCase.execute({
      userId: 'user-id',
      organizationId: 'organization-id',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.organization).toBe(organization);
    expect(tokenService.issueAccessToken).toHaveBeenCalledWith({
      userId: 'user-id',
      organizationId: 'organization-id',
      memberId: 'member-id',
      roles: ['MANAGER'],
    });
  });
});
