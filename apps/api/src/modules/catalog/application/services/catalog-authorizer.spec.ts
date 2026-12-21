import { describe, expect, it, vi } from 'vitest';
import { CatalogAuthorizer } from './catalog-authorizer.js';
import type { AuthRbacRepositoryPort } from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { CatalogPermissionDeniedError } from '@catalog/domain/errors/catalog-domain.errors.js';

describe('CatalogAuthorizer', () => {
  it('allows an active member with catalog.write', async () => {
    const repository = {
      getMemberAuthorization: vi.fn(async () => ({
        organizationId: 'organization-id',
        memberId: 'member-id',
        userId: 'user-id',
        status: 'ACTIVE' as const,
        roles: ['MANAGER'],
        permissions: ['catalog.write'],
      })),
    } satisfies Pick<AuthRbacRepositoryPort, 'getMemberAuthorization'>;
    const authorizer = new CatalogAuthorizer(repository);

    await expect(
      authorizer.requirePermission(
        {
          organizationId: 'organization-id',
          memberId: 'member-id',
        },
        'catalog.write',
      ),
    ).resolves.toBeUndefined();
  });

  it('rejects a member without catalog.read', async () => {
    const repository = {
      getMemberAuthorization: vi.fn(async () => ({
        organizationId: 'organization-id',
        memberId: 'member-id',
        userId: 'user-id',
        status: 'ACTIVE' as const,
        roles: ['OPERATOR'],
        permissions: ['catalog.write'],
      })),
    } satisfies Pick<AuthRbacRepositoryPort, 'getMemberAuthorization'>;
    const authorizer = new CatalogAuthorizer(repository);

    await expect(
      authorizer.requirePermission(
        {
          organizationId: 'organization-id',
          memberId: 'member-id',
        },
        'catalog.read',
      ),
    ).rejects.toBeInstanceOf(CatalogPermissionDeniedError);
  });
});
