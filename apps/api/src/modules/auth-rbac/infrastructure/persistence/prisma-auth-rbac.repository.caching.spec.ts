import { describe, expect, it, vi } from 'vitest';
import { CACHE_NAMESPACES } from '@shared/cache/cache.config.js';
import { PrismaAuthRbacRepository } from './prisma-auth-rbac.repository.js';

describe('PrismaAuthRbacRepository caching', () => {
  function createCache() {
    return {
      getOrSet: vi.fn(
        async <T>(options: { loader: () => Promise<T> }): Promise<T> =>
          options.loader(),
      ),
      invalidateScope: vi.fn(async () => undefined),
    };
  }

  it('caches member authorization lookups per organization membership', async () => {
    const cache = createCache();
    const prisma = {
      organizationMember: {
        findFirst: vi.fn(async () => ({
          id: 'member-id',
          organizationId: 'organization-id',
          userId: 'user-id',
          status: 'ACTIVE',
          roles: [
            {
              role: {
                key: 'MANAGER',
                permissions: [{ permission: { key: 'catalog.read' } }],
              },
            },
          ],
        })),
      },
    };
    const repository = new PrismaAuthRbacRepository(
      prisma as never,
      cache as never,
    );

    await expect(
      repository.getMemberAuthorization('organization-id', 'member-id'),
    ).resolves.toMatchObject({
      memberId: 'member-id',
      permissions: ['catalog.read'],
      status: 'ACTIVE',
    });
    expect(cache.getOrSet).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'authz:organization-id:member-id',
        ttlSeconds: expect.any(Number),
        scope: {
          namespace: CACHE_NAMESPACES.AUTHZ,
          organizationId: 'organization-id',
        },
      }),
    );
  });

  it('invalidates authorization cache after role assignment', async () => {
    const cache = createCache();
    const prisma = {
      organizationMember: {
        findFirst: vi.fn(async () => ({ id: 'member-id' })),
      },
      role: {
        findFirst: vi.fn(async () => ({ id: 'role-id' })),
      },
      memberRole: {
        createMany: vi.fn(async () => ({ count: 1 })),
      },
    };
    const repository = new PrismaAuthRbacRepository(
      prisma as never,
      cache as never,
    );

    await repository.assignRoleToMember(
      'organization-id',
      'member-id',
      'role-id',
    );

    expect(cache.invalidateScope).toHaveBeenCalledWith(
      CACHE_NAMESPACES.AUTHZ,
      'organization-id',
    );
  });
});
