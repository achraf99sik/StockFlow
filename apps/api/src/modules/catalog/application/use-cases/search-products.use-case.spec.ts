import { describe, expect, it, vi } from 'vitest';
import { SearchProductsUseCase } from './search-products.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('SearchProductsUseCase', () => {
  it('passes search, category, and availability filters to the repository', async () => {
    const repository = {
      listProducts: vi.fn(async () => ({
        items: [],
        total: 0,
        page: 2,
        limit: 10,
      })),
    } satisfies Pick<CatalogRepositoryPort, 'listProducts'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CatalogAuthorizer;
    const useCase = new SearchProductsUseCase(repository, authorizer);

    const result = await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        query: '  widget ',
        categoryId: 'category-id',
        availability: 'ACTIVE',
        page: 2,
        limit: 10,
      },
    );

    expect(result.page).toBe(2);
    expect(repository.listProducts).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      query: 'widget',
      categoryId: 'category-id',
      availability: 'ACTIVE',
      page: 2,
      limit: 10,
    });
  });
});
