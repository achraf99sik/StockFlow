import { describe, expect, it, vi } from 'vitest';
import { ViewDashboardUseCase } from './view-dashboard.use-case.js';
import type { ReportingAuditRepositoryPort } from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import type { ReportingAuthorizer } from '@reporting-audit/application/services/reporting-authorizer.js';

describe('ViewDashboardUseCase', () => {
  it('returns dashboard totals and recent activity', async () => {
    const dashboard = {
      totalProducts: 10,
      activeProducts: 8,
      totalWarehouses: 3,
      activeWarehouses: 2,
      totalStockQuantity: '42',
      inventoryValue: '210',
      lowStockCount: 2,
      recentMovements: [],
      stockDistribution: [],
    };
    const repository = {
      getDashboard: vi.fn(async () => dashboard),
    } satisfies Pick<ReportingAuditRepositoryPort, 'getDashboard'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as ReportingAuthorizer;
    const useCase = new ViewDashboardUseCase(repository, authorizer);

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        {
          warehouseId: 'warehouse-id',
          from: new Date('2026-01-01T00:00:00.000Z'),
          to: new Date('2026-01-31T00:00:00.000Z'),
        },
      ),
    ).resolves.toBe(dashboard);

    expect(repository.getDashboard).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      from: new Date('2026-01-01T00:00:00.000Z'),
      to: new Date('2026-01-31T00:00:00.000Z'),
    });
  });
});
