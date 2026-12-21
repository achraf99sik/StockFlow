import { describe, expect, it, vi } from 'vitest';
import { ConfigureOrganizationUseCase } from './configure-organization.use-case.js';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import type { OrganizationRepositoryPort } from '@organization/domain/ports/organization.repository.port.js';
import type { AuthRbacRepositoryPort } from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { OrganizationPermissionDeniedError } from '@organization/domain/errors/organization-domain.errors.js';

function createOrganization(): Organization {
  return Organization.create({
    id: 'organization-id',
    name: 'Original name',
    slug: 'original-name',
    timezone: 'Africa/Casablanca',
    defaultCurrency: 'MAD',
    allowNegativeStock: false,
  });
}

function createDependencies() {
  const organization = createOrganization();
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

  return {
    useCase: new ConfigureOrganizationUseCase(repository, authRepository),
    repository,
    authRepository,
  };
}

describe('ConfigureOrganizationUseCase', () => {
  it('updates organization settings with org.configure permission', async () => {
    const dependencies = createDependencies();

    const result = await dependencies.useCase.execute({
      organizationId: 'organization-id',
      actorMemberId: 'member-id',
      name: 'Updated name',
      defaultCurrency: 'eur',
      allowNegativeStock: true,
    });

    expect(result.name).toBe('Updated name');
    expect(result.defaultCurrency).toBe('EUR');
    expect(result.allowNegativeStock).toBe(true);
    expect(dependencies.repository.update).toHaveBeenCalledOnce();
  });

  it('rejects actors without org.configure permission', async () => {
    const dependencies = createDependencies();
    dependencies.authRepository.getMemberAuthorization.mockResolvedValue({
      organizationId: 'organization-id',
      memberId: 'member-id',
      userId: 'user-id',
      status: 'ACTIVE',
      roles: ['VIEWER'],
      permissions: ['org.read'],
    });

    await expect(
      dependencies.useCase.execute({
        organizationId: 'organization-id',
        actorMemberId: 'member-id',
        name: 'Updated name',
      }),
    ).rejects.toBeInstanceOf(OrganizationPermissionDeniedError);
  });
});
