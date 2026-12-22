import { describe, expect, it } from 'vitest';
import { toDashboardSummaryDto } from './reporting-response.mapper.js';

describe('Dashboard stock distribution', () => {
  it('maps warehouse quantities', () => {
    const dashboard = toDashboardSummaryDto({
      totalProducts: 1,
      activeProducts: 1,
      totalWarehouses: 1,
      activeWarehouses: 1,
      totalStockQuantity: '10',
      inventoryValue: '50',
      lowStockCount: 0,
      recentMovements: [],
      stockDistribution: [
        {
          warehouseId: 'warehouse-id',
          warehouseCode: 'WH-1',
          warehouseName: 'Main',
          quantity: '10',
        },
      ],
    });

    expect(dashboard.stockDistribution[0]).toMatchObject({
      warehouseCode: 'WH-1',
      quantity: '10',
    });
  });
});
