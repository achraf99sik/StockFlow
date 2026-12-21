import { describe, expect, it, vi } from 'vitest';
import { ExportMovementHistoryUseCase } from './export-movement-history.use-case.js';
import type { InventoryRepositoryPort } from '@inventory/domain/ports/inventory.repository.port.js';
import type { InventoryAuthorizer } from '@inventory/application/services/inventory-authorizer.js';

describe('ExportMovementHistoryUseCase', () => {
  it('exports movement history as CSV', async () => {
    const repository = {
      listMovementHistory: vi.fn(async () => ({
        items: [
          {
            id: 'movement-id',
            organizationId: 'organization-id',
            createdByMemberId: 'member-id',
            inventorySessionId: null,
            reversalOfId: null,
            reversedById: null,
            type: 'RECEIPT' as const,
            reasonCode: null,
            reversalReason: null,
            reference: 'PO-1',
            notes: null,
            idempotencyKey: 'receipt-1',
            occurredAt: new Date('2026-01-01T00:00:00.000Z'),
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            entries: [
              {
                id: 'entry-id',
                organizationId: 'organization-id',
                movementId: 'movement-id',
                productId: 'product-id',
                warehouseId: 'warehouse-id',
                delta: '5',
                balanceAfter: '5',
                createdAt: new Date('2026-01-01T00:00:00.000Z'),
              },
            ],
          },
        ],
        total: 1,
        page: 1,
        limit: 1000,
      })),
    } satisfies Pick<InventoryRepositoryPort, 'listMovementHistory'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as InventoryAuthorizer;
    const useCase = new ExportMovementHistoryUseCase(repository, authorizer);

    const csv = await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      { page: 1, limit: 20 },
    );

    expect(csv).toContain('movement_id,type,occurred_at');
    expect(csv).toContain('"movement-id","RECEIPT"');
    expect(csv).toContain('"5","5"');
  });
});
