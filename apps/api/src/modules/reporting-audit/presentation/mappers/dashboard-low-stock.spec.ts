import { describe, expect, it } from 'vitest';
import { toDashboardSummaryDto } from './reporting-response.mapper.js';

describe('Dashboard low-stock count', () => {
  it('maps low-stock products', () => {
    const dashboard = toDashboardSummaryDto({
      totalProducts: 2,
      activeProducts: 2,
      totalWarehouses: 1,
      activeWarehouses: 1,
      totalStockQuantity: '5',
      inventoryValue: '25',
      lowStockCount: 2,
      recentMovements: [],
      stockDistribution: [],
    });

    expect(dashboard.lowStockCount).toBe(2);
  });
});
