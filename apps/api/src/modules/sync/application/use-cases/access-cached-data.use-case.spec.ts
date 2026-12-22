import { describe, expect, it, vi } from 'vitest';
import { AccessCachedDataUseCase } from './access-cached-data.use-case.js';
import type { CatalogRepositoryPort } from '@catalog/domain/ports/catalog.repository.port.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { SyncAuthorizer } from '@sync/application/services/sync-authorizer.js';

describe('AccessCachedDataUseCase', () => {
  it('returns active products, warehouses, and stock balances', async () => {
    const catalogRepository = {
      listProducts: vi.fn(async () => ({
        items: [],
        total: 0,
        page: 1,
        limit: 100,
      })),
      listWarehouses: vi.fn(async () => []),
    } satisfies Pick<
      CatalogRepositoryPort,
      'listProducts' | 'listWarehouses'
    >;
    const inventoryRepository = {
      listStockBalances: vi.fn(async () => ({
        items: [],
        total: 0,
        page: 1,
        limit: 100,
      })),
    } satisfies Pick<InventoryRepositoryPort, 'listStockBalances'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as SyncAuthorizer;
    const useCase = new AccessCachedDataUseCase(
      catalogRepository,
      inventoryRepository,
      authorizer,
    );

    await expect(
      useCase.execute({
        organizationId: 'organization-id',
        memberId: 'member-id',
      }),
    ).resolves.toEqual({
      products: [],
      warehouses: [],
      stockBalances: [],
    });

    expect(catalogRepository.listProducts).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      availability: 'ACTIVE',
      page: 1,
      limit: 100,
    });
  });
});
