import { describe, expect, it, vi } from 'vitest';
import { ManageProductsUseCase } from './manage-products.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

const product = {
  id: 'product-id',
  organizationId: 'organization-id',
  categoryId: null,
  sku: 'SKU-1',
  name: 'Original',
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
};

describe('ManageProductsUseCase edit', () => {
  it('updates product information', async () => {
    const repository = {
      findProductById: vi.fn(async () => product),
      findCategoryById: vi.fn(async () => null),
      updateProduct: vi.fn(async (input) => ({
        ...product,
        ...input,
        reorderLevel:
          input.reorderLevel === undefined ? null : input.reorderLevel,
      })),
    } satisfies Pick<
      CatalogRepositoryPort,
      'findProductById' | 'findCategoryById' | 'updateProduct'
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

    const result = await useCase.update(
      { organizationId: 'organization-id', memberId: 'member-id' },
      { productId: 'product-id', name: '  Updated  ', sku: ' SKU-2 ' },
    );

    expect(result.name).toBe('Updated');
    expect(result.sku).toBe('SKU-2');
    expect(repository.updateProduct).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      productId: 'product-id',
      categoryId: undefined,
      sku: 'SKU-2',
      name: 'Updated',
      description: undefined,
      unit: undefined,
      reorderLevel: undefined,
      isActive: undefined,
    });
  });
});
