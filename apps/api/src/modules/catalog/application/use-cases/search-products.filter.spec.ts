import { describe, expect, it, vi } from 'vitest';
import { SearchProductsUseCase } from './search-products.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('SearchProductsUseCase availability filter', () => {
  it('supports all availability states', async () => {
    const repository = {
      listProducts: vi.fn(async () => ({
        items: [],
        total: 0,
        page: 1,
        limit: 20,
      })),
    } satisfies Pick<CatalogRepositoryPort, 'listProducts'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CatalogAuthorizer;
    const useCase = new SearchProductsUseCase(repository, authorizer);

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        availability: 'ALL',
        page: 1,
        limit: 20,
      },
    );

    expect(repository.listProducts).toHaveBeenCalledWith(
      expect.objectContaining({ availability: 'ALL' }),
    );
  });
});
