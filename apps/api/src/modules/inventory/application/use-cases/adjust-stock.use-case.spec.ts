import { describe, expect, it, vi } from 'vitest';
import { AdjustStockUseCase } from './adjust-stock.use-case.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryAuthorizer } from '@inventory/application/services/inventory-authorizer.js';

describe('AdjustStockUseCase', () => {
  it('posts a signed adjustment with a reason', async () => {
    const repository = {
      postMovement: vi.fn(async (input) => ({
        id: 'movement-id',
        organizationId: input.organizationId,
        createdByMemberId: input.createdByMemberId,
        inventorySessionId: null,
        reversalOfId: null,
        reversedById: null,
        type: input.type,
        reasonCode: input.reasonCode ?? null,
        reversalReason: null,
        reference: null,
        notes: null,
        idempotencyKey: input.idempotencyKey,
        occurredAt: new Date(),
        createdAt: new Date(),
        entries: [],
      })),
    } satisfies Pick<InventoryRepositoryPort, 'postMovement'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as InventoryAuthorizer;
    const useCase = new AdjustStockUseCase(repository, authorizer);

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        productId: 'product-id',
        warehouseId: 'warehouse-id',
        quantity: -2,
        reasonCode: 'DAMAGED',
        idempotencyKey: 'adjustment-1',
      },
    );

    expect(repository.postMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'ADJUSTMENT',
        reasonCode: 'DAMAGED',
        entries: [
          {
            productId: 'product-id',
            warehouseId: 'warehouse-id',
            delta: '-2',
          },
        ],
      }),
    );
  });
});
