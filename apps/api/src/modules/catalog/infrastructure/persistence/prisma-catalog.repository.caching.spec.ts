import { describe, expect, it, vi } from 'vitest';
import { CACHE_NAMESPACES } from '@shared/cache/cache.config.js';
import { PrismaCatalogRepository } from './prisma-catalog.repository.js';

describe('PrismaCatalogRepository caching', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  function createRepository() {
    const cache = {
      getOrSet: vi.fn(
        async <T>(options: { loader: () => Promise<T> }): Promise<T> =>
          options.loader(),
      ),
      invalidateScope: vi.fn(async () => undefined),
    };
    const prisma = {
      category: {
        findMany: vi.fn(async () => [
          {
            id: 'category-id',
            organizationId: 'organization-id',
            name: 'Tools',
            description: null,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          },
        ]),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
          id: 'category-id',
          ...data,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        })),
      },
    };
    return {
      cache,
      repository: new PrismaCatalogRepository(prisma as never, cache as never),
    };
  }

  it('caches category lists within the organization catalog scope', async () => {
    const { cache, repository } = createRepository();

    const categories = await repository.listCategories('organization-id');

    expect(categories).toHaveLength(1);
    expect(cache.getOrSet).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'catalog:organization-id:categories',
        ttlSeconds: expect.any(Number),
        scope: {
          namespace: CACHE_NAMESPACES.CATALOG,
          organizationId: 'organization-id',
        },
      }),
    );
  });

  it('invalidates dependent organization caches after catalog writes', async () => {
    const { cache, repository } = createRepository();

    await repository.createCategory({
      organizationId: 'organization-id',
      name: 'Tools',
    });

    expect(cache.invalidateScope).toHaveBeenCalledWith(
      CACHE_NAMESPACES.CATALOG,
      'organization-id',
    );
    expect(cache.invalidateScope).toHaveBeenCalledWith(
      CACHE_NAMESPACES.WAREHOUSE_STOCK,
      'organization-id',
    );
    expect(cache.invalidateScope).toHaveBeenCalledWith(
      CACHE_NAMESPACES.INVENTORY,
      'organization-id',
    );
    expect(cache.invalidateScope).toHaveBeenCalledWith(
      CACHE_NAMESPACES.REPORTING,
      'organization-id',
    );
  });
});
