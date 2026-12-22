import { describe, expect, it, vi } from 'vitest';
import { ManageProductsUseCase } from './manage-products.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('ManageProductsUseCase reorder level', () => {
  it('passes a minimum stock level to the repository', async () => {
    const repository = {
      createProduct: vi.fn(async (input) => ({
        id: 'product-id',
        organizationId: input.organizationId,
        categoryId: null,
        sku: input.sku,
        name: input.name,
        description: null,
        unit: input.unit,
        reorderLevel: input.reorderLevel ?? null,
        unitCost: input.unitCost ?? null,
        isActive: true,
        version: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        barcodes: [],
      })),
    } satisfies Pick<CatalogRepositoryPort, 'createProduct'>;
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

    await useCase.create(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        sku: 'SKU-1',
        name: 'Product',
        unit: 'PIECE',
        reorderLevel: '2.5',
      },
    );

    expect(repository.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        reorderLevel: '2.5',
      }),
    );
  });
});
