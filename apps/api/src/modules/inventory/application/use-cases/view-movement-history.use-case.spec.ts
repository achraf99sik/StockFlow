import { describe, expect, it, vi } from 'vitest';
import { ViewMovementHistoryUseCase } from './view-movement-history.use-case.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryAuthorizer } from '@inventory/application/services/inventory-authorizer.js';

describe('ViewMovementHistoryUseCase', () => {
  it('passes date, type, product, and warehouse filters', async () => {
    const repository = {
      listMovementHistory: vi.fn(async () => ({
        items: [],
        total: 0,
        page: 1,
        limit: 20,
      })),
    } satisfies Pick<InventoryRepositoryPort, 'listMovementHistory'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as InventoryAuthorizer;
    const useCase = new ViewMovementHistoryUseCase(repository, authorizer);
    const from = new Date('2026-01-01T00:00:00.000Z');
    const to = new Date('2026-01-31T00:00:00.000Z');

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        from,
        to,
        type: 'RECEIPT',
        productId: 'product-id',
        warehouseId: 'warehouse-id',
        page: 1,
        limit: 20,
      },
    );

    expect(repository.listMovementHistory).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      from,
      to,
      type: 'RECEIPT',
      productId: 'product-id',
      warehouseId: 'warehouse-id',
      page: 1,
      limit: 20,
    });
  });
});
