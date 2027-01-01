import { describe, expect, it, vi } from 'vitest';
import { ManageRolesAndPermissionsUseCase } from './manage-roles-and-permissions.use-case.js';
import type { AuthRbacRepositoryPort } from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { AuthPermissionDeniedError } from '@auth-rbac/domain/errors/auth-domain.errors.js';

function createDependencies() {
  const repository = {
    getMemberAuthorization: vi.fn(async () => ({
      organizationId: 'organization-id',
      memberId: 'actor-member-id',
      userId: 'actor-user-id',
      status: 'ACTIVE' as const,
      roles: ['ADMIN'],
      permissions: ['roles.manage'],
    })),
    listOrganizationMembers: vi.fn(async () => []),
    listOrganizationRoles: vi.fn(async () => []),
    assignRoleToMember: vi.fn(async () => undefined),
    setRolePermissions: vi.fn(async () => undefined),
    suspendMember: vi.fn(async () => undefined),
  } satisfies Pick<
    AuthRbacRepositoryPort,
    | 'getMemberAuthorization'
    | 'listOrganizationMembers'
    | 'listOrganizationRoles'
    | 'assignRoleToMember'
    | 'setRolePermissions'
    | 'suspendMember'
  >;

  return {
    useCase: new ManageRolesAndPermissionsUseCase(repository),
    repository,
  };
}

describe('ManageRolesAndPermissionsUseCase', () => {
  it('assigns a role when the actor has roles.manage', async () => {
    const dependencies = createDependencies();

    await dependencies.useCase.assignRole({
      organizationId: 'organization-id',
      actorMemberId: 'actor-member-id',
      memberId: 'target-member-id',
      roleId: 'role-id',
    });

    expect(dependencies.repository.assignRoleToMember).toHaveBeenCalledWith(
      'organization-id',
      'target-member-id',
      'role-id',
    );
  });

  it('rejects role management without the required permission', async () => {
    const dependencies = createDependencies();
    dependencies.repository.getMemberAuthorization.mockResolvedValue({
      organizationId: 'organization-id',
      memberId: 'actor-member-id',
      userId: 'actor-user-id',
      status: 'ACTIVE',
      roles: ['VIEWER'],
      permissions: ['catalog.read'],
    });

    await expect(
      dependencies.useCase.assignRole({
        organizationId: 'organization-id',
        actorMemberId: 'actor-member-id',
        memberId: 'target-member-id',
        roleId: 'role-id',
      }),
    ).rejects.toBeInstanceOf(AuthPermissionDeniedError);
  });
});
