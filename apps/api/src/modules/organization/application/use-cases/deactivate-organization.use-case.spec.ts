import { describe, expect, it, vi } from 'vitest';
import { DeactivateOrganizationUseCase } from './deactivate-organization.use-case.js';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import type { OrganizationRepositoryPort } from '@organization/domain/ports/organization.repository.port.js';
import type { AuthRbacRepositoryPort } from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';

describe('DeactivateOrganizationUseCase', () => {
  it('deactivates an organization with org.configure permission', async () => {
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
      update: vi.fn(async (value: Organization) => value),
    } satisfies Pick<OrganizationRepositoryPort, 'findById' | 'update'>;
    const authRepository = {
      getMemberAuthorization: vi.fn(async () => ({
        organizationId: 'organization-id',
        memberId: 'member-id',
        userId: 'user-id',
        status: 'ACTIVE' as const,
        roles: ['OWNER'],
        permissions: ['org.configure'],
      })),
    } satisfies Pick<AuthRbacRepositoryPort, 'getMemberAuthorization'>;
    const useCase = new DeactivateOrganizationUseCase(
      repository,
      authRepository,
    );

    await useCase.execute({
      organizationId: 'organization-id',
      actorMemberId: 'member-id',
    });

    expect(organization.deletedAt).not.toBeNull();
    expect(repository.update).toHaveBeenCalledWith(organization);
  });
});
