import { describe, expect, it, vi } from 'vitest';
import { ViewStockBalancesUseCase } from './view-stock-balances.use-case.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryAuthorizer } from '@inventory/application/services/inventory-authorizer.js';

describe('ViewStockBalancesUseCase', () => {
  it('lists current balances for a product and warehouse', async () => {
    const repository = {
      listStockBalances: vi.fn(async () => ({
        items: [],
        total: 0,
        page: 1,
        limit: 20,
      })),
      listLowStock: vi.fn(async () => []),
    } satisfies Pick<
      InventoryRepositoryPort,
      'listStockBalances' | 'listLowStock'
    >;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as InventoryAuthorizer;
    const useCase = new ViewStockBalancesUseCase(repository, authorizer);

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        productId: 'product-id',
        warehouseId: 'warehouse-id',
        page: 1,
        limit: 20,
      },
    );

    expect(repository.listStockBalances).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      productId: 'product-id',
      warehouseId: 'warehouse-id',
      page: 1,
      limit: 20,
    });
  });

  it('lists low-stock balances', async () => {
    const repository = {
      listStockBalances: vi.fn(),
      listLowStock: vi.fn(async () => []),
    } satisfies Pick<
      InventoryRepositoryPort,
      'listStockBalances' | 'listLowStock'
    >;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as InventoryAuthorizer;
    const useCase = new ViewStockBalancesUseCase(repository, authorizer);

    await useCase.lowStock({
      organizationId: 'organization-id',
      memberId: 'member-id',
    });

    expect(repository.listLowStock).toHaveBeenCalledWith('organization-id');
  });
});
