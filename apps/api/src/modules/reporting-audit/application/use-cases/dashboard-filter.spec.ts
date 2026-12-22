import { describe, expect, it, vi } from 'vitest';
import { ViewDashboardUseCase } from './view-dashboard.use-case.js';
import type { ReportingAuditRepositoryPort } from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import type { ReportingAuthorizer } from '@reporting-audit/application/services/reporting-authorizer.js';

describe('ViewDashboardUseCase filters', () => {
  it('passes warehouse and date filters', async () => {
    const repository = {
      getDashboard: vi.fn(async () => ({
        totalProducts: 0,
        activeProducts: 0,
        totalWarehouses: 0,
        activeWarehouses: 0,
        totalStockQuantity: '0',
        inventoryValue: '0',
        lowStockCount: 0,
        recentMovements: [],
        stockDistribution: [],
      })),
    } satisfies Pick<ReportingAuditRepositoryPort, 'getDashboard'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as ReportingAuthorizer;
    const useCase = new ViewDashboardUseCase(repository, authorizer);
    const from = new Date('2026-01-01T00:00:00.000Z');
    const to = new Date('2026-01-31T00:00:00.000Z');

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      { warehouseId: 'warehouse-id', from, to },
    );

    expect(repository.getDashboard).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      from,
      to,
    });
  });
});
