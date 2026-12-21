import { describe, expect, it, vi } from 'vitest';
import { RecordStockReceiptUseCase } from './record-stock-receipt.use-case.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryAuthorizer } from '@inventory/application/services/inventory-authorizer.js';

describe('RecordStockReceiptUseCase', () => {
  it('posts a positive stock receipt', async () => {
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
    const useCase = new RecordStockReceiptUseCase(repository, authorizer);

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        productId: 'product-id',
        warehouseId: 'warehouse-id',
        quantity: 5,
        idempotencyKey: 'receipt-1',
      },
    );

    expect(repository.postMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'RECEIPT',
        entries: [
          {
            productId: 'product-id',
            warehouseId: 'warehouse-id',
            delta: '5',
          },
        ],
      }),
    );
  });
});
