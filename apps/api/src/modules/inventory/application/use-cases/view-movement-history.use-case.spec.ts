import { describe, expect, it, vi } from 'vitest';
import { ViewMovementHistoryUseCase } from './view-movement-history.use-case.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryAuthorizer } from '@inventory/application/services/inventory-authorizer.js';

describe('ViewMovementHistoryUseCase', () => {
  it('lists movement history', async () => {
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

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      { page: 1, limit: 20 },
    );

    expect(repository.listMovementHistory).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      from: undefined,
      to: undefined,
      type: undefined,
      productId: undefined,
      warehouseId: undefined,
      page: 1,
      limit: 20,
    });
  });
});
