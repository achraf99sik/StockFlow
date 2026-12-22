import { describe, expect, it, vi } from 'vitest';
import { ManageBarcodesUseCase } from './manage-barcodes.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('ManageBarcodesUseCase', () => {
  it('creates a barcode for an existing product', async () => {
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
      createBarcode: vi.fn(async (organizationId, productId, barcode) => ({
        id: 'barcode-id',
        organizationId,
        productId,
        barcode,
        createdAt: new Date(),
      })),
    } satisfies Pick<
      CatalogRepositoryPort,
      'findProductById' | 'createBarcode'
    >;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CatalogAuthorizer;
    const useCase = new ManageBarcodesUseCase(
      repository as unknown as Pick<
        CatalogRepositoryPort,
        | 'findProductById'
        | 'createBarcode'
        | 'deleteBarcode'
        | 'listBarcodes'
      >,
      authorizer,
    );

    const barcode = await useCase.create(
      { organizationId: 'organization-id', memberId: 'member-id' },
      'product-id',
      '  123456789  ',
    );

    expect(barcode.barcode).toBe('123456789');
    expect(repository.createBarcode).toHaveBeenCalledWith(
      'organization-id',
      'product-id',
      '123456789',
    );
  });
});
