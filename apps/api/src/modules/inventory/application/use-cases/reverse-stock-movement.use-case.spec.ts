import { describe, expect, it, vi } from 'vitest';
import { ReverseStockMovementUseCase } from './reverse-stock-movement.use-case.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryAuthorizer } from '@inventory/application/services/inventory-authorizer.js';

describe('ReverseStockMovementUseCase', () => {
  it('posts compensating entries for a movement', async () => {
    const repository = {
      findMovementById: vi.fn(async () => ({
        id: 'movement-id',
        organizationId: 'organization-id',
        createdByMemberId: 'creator-id',
        inventorySessionId: null,
        reversalOfId: null,
        reversedById: null,
        type: 'RECEIPT' as const,
        reasonCode: null,
        reversalReason: null,
        reference: 'PO-1',
        notes: null,
        idempotencyKey: 'receipt-1',
        occurredAt: new Date(),
        createdAt: new Date(),
        entries: [
          {
            id: 'entry-id',
            organizationId: 'organization-id',
            movementId: 'movement-id',
            productId: 'product-id',
            warehouseId: 'warehouse-id',
            delta: '5',
            balanceAfter: '5',
            createdAt: new Date(),
          },
        ],
      })),
      postMovement: vi.fn(async (input) => ({
        id: 'reversal-id',
        organizationId: input.organizationId,
        createdByMemberId: input.createdByMemberId,
        inventorySessionId: null,
        reversalOfId: input.reversalOfId ?? null,
        reversedById: null,
        type: input.type,
        reasonCode: input.reasonCode ?? null,
        reversalReason: input.reversalReason ?? null,
        reference: input.reference ?? null,
        notes: input.notes ?? null,
        idempotencyKey: input.idempotencyKey,
        occurredAt: new Date(),
        createdAt: new Date(),
        entries: [],
      })),
    } satisfies Pick<
      InventoryRepositoryPort,
      'findMovementById' | 'postMovement'
    >;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as InventoryAuthorizer;
    const useCase = new ReverseStockMovementUseCase(repository, authorizer);

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        movementId: 'movement-id',
        idempotencyKey: 'reversal-1',
        reason: 'Incorrect receipt',
      },
    );

    expect(repository.postMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'RECEIPT',
        reversalOfId: 'movement-id',
        reversalReason: 'Incorrect receipt',
        entries: [
          {
            productId: 'product-id',
            warehouseId: 'warehouse-id',
            delta: '-5',
          },
        ],
      }),
    );
  });
});
