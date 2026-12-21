import { describe, expect, it, vi } from 'vitest';
import { ManageWarehousesUseCase } from './manage-warehouses.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { CatalogAuthorizer } from '@catalog/application/services/catalog-authorizer.js';

describe('ManageWarehousesUseCase stock', () => {
  it('lists stock quantities for a warehouse', async () => {
    const stock = [
      {
        id: 'balance-id',
        organizationId: 'organization-id',
        productId: 'product-id',
        warehouseId: 'warehouse-id',
        productSku: 'SKU-1',
        productName: 'Product',
        productUnit: 'PIECE' as const,
        quantity: '12.500',
        version: 0,
        updatedAt: new Date(),
      },
    ];
    const repository = {
      findWarehouseById: vi.fn(async () => ({
        id: 'warehouse-id',
        organizationId: 'organization-id',
        code: 'WH-1',
        name: 'Main',
        description: null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      })),
      listWarehouseStock: vi.fn(async () => stock),
    };
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as CatalogAuthorizer;
    const useCase = new ManageWarehousesUseCase(
      repository as unknown as Pick<
        CatalogRepositoryPort,
        | 'createWarehouse'
        | 'findWarehouseById'
        | 'findActiveWarehouseById'
        | 'listWarehouses'
        | 'updateWarehouse'
        | 'archiveWarehouse'
        | 'listWarehouseStock'
      >,
      authorizer,
    );

    await expect(
      useCase.listStock(
        { organizationId: 'organization-id', memberId: 'member-id' },
        'warehouse-id',
      ),
    ).resolves.toEqual(stock);
  });
});
