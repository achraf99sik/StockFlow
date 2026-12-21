import { describe, expect, it, vi } from 'vitest';
import { TransferStockUseCase } from './transfer-stock.use-case.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryAuthorizer } from '@inventory/application/services/inventory-authorizer.js';

describe('TransferStockUseCase', () => {
  it('posts outgoing and incoming entries atomically', async () => {
    const repository = {
      postMovement: vi.fn(async (input) => ({
        id: 'movement-id',
        organizationId: input.organizationId,
        createdByMemberId: input.createdByMemberId,
        inventorySessionId: null,
        reversalOfId: null,
        reversedById: null,
        type: input.type,
        reasonCode: null,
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
    const useCase = new TransferStockUseCase(repository, authorizer);

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        productId: 'product-id',
        sourceWarehouseId: 'source-id',
        destinationWarehouseId: 'destination-id',
        quantity: 4,
        idempotencyKey: 'transfer-1',
      },
    );

    expect(repository.postMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'TRANSFER',
        entries: [
          {
            productId: 'product-id',
            warehouseId: 'source-id',
            delta: '-4',
          },
          {
            productId: 'product-id',
            warehouseId: 'destination-id',
            delta: '4',
          },
        ],
      }),
    );
  });
});
