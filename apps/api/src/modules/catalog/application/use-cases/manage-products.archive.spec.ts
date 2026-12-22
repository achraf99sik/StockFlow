import { describe, expect, it, vi } from 'vitest';
import { ManageProductsUseCase } from './manage-products.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('ManageProductsUseCase archive', () => {
  it('archives an existing product', async () => {
    const repository = {
      findProductById: vi.fn(async () => ({
        id: 'product-id',
        organizationId: 'organization-id',
        categoryId: null,
        sku: 'SKU-1',
        name: 'Product',
        description: null,
        unit: 'PIECE' as const,
        reorderLevel: null,
        unitCost: null,
        isActive: true,
        version: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        barcodes: [],
      })),
      archiveProduct: vi.fn(async () => undefined),
    } satisfies Pick<
      CatalogRepositoryPort,
      'findProductById' | 'archiveProduct'
    >;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CatalogAuthorizer;
    const useCase = new ManageProductsUseCase(
      repository as unknown as Pick<
        CatalogRepositoryPort,
        | 'findProductById'
        | 'findCategoryById'
        | 'createProduct'
        | 'updateProduct'
        | 'archiveProduct'
      >,
      authorizer,
    );

    await useCase.archive(
      { organizationId: 'organization-id', memberId: 'member-id' },
      'product-id',
    );

    expect(repository.archiveProduct).toHaveBeenCalledWith(
      'organization-id',
      'product-id',
    );
  });
});
