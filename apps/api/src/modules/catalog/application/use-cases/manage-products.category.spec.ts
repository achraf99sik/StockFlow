import { describe, expect, it, vi } from 'vitest';
import { ManageProductsUseCase } from './manage-products.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('ManageProductsUseCase category assignment', () => {
  it('requires an existing category before assigning it', async () => {
    const repository = {
      createProduct: vi.fn(async (input) => ({
        id: 'product-id',
        organizationId: input.organizationId,
        categoryId: input.categoryId ?? null,
        sku: input.sku,
        name: input.name,
        description: input.description ?? null,
        unit: input.unit,
        reorderLevel: input.reorderLevel ?? null,
        unitCost: input.unitCost ?? null,
        isActive: input.isActive ?? true,
        version: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        barcodes: [],
      })),
      findCategoryById: vi.fn(async () => ({
        id: 'category-id',
        organizationId: 'organization-id',
        name: 'Tools',
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      })),
    } satisfies Pick<
      CatalogRepositoryPort,
      'createProduct' | 'findCategoryById'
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

    await useCase.create(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        categoryId: 'category-id',
        sku: 'SKU-1',
        name: 'Product',
        unit: 'PIECE',
      },
    );

    expect(repository.findCategoryById).toHaveBeenCalledWith(
      'organization-id',
      'category-id',
    );
  });
});
