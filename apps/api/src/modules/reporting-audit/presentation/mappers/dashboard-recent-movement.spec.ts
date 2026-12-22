import { describe, expect, it } from 'vitest';
import { toDashboardSummaryDto } from './reporting-response.mapper.js';

describe('Dashboard recent movements', () => {
  it('maps recent movement actor and timestamp', () => {
    const dashboard = toDashboardSummaryDto({
      totalProducts: 1,
      activeProducts: 1,
      totalWarehouses: 1,
      activeWarehouses: 1,
      totalStockQuantity: '10',
      inventoryValue: '50',
      lowStockCount: 0,
      recentMovements: [
        {
          id: 'movement-id',
          type: 'RECEIPT',
          reference: 'PO-1',
          occurredAt: new Date('2026-01-01T00:00:00.000Z'),
          createdByMemberId: 'member-id',
          createdByName: 'Operator One',
          entryCount: 1,
        },
      ],
      stockDistribution: [],
    });

    expect(dashboard.recentMovements[0]).toMatchObject({
      id: 'movement-id',
      createdByName: 'Operator One',
      occurredAt: '2026-01-01T00:00:00.000Z',
    });
  });
});
