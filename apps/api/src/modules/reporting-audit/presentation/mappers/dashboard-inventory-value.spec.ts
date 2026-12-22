import { describe, expect, it } from 'vitest';
import { toDashboardSummaryDto } from './reporting-response.mapper.js';

describe('Dashboard inventory value', () => {
  it('maps the calculated inventory value', () => {
    const dashboard = toDashboardSummaryDto({
      totalProducts: 1,
      activeProducts: 1,
      totalWarehouses: 1,
      activeWarehouses: 1,
      totalStockQuantity: '10',
      inventoryValue: '50',
      lowStockCount: 0,
      recentMovements: [],
      stockDistribution: [],
    });

    expect(dashboard.inventoryValue).toBe('50');
  });
});
