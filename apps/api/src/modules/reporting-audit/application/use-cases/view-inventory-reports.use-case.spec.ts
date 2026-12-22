import { describe, expect, it, vi } from 'vitest';
import { ViewInventoryReportsUseCase } from './view-inventory-reports.use-case.js';
import type { ReportingAuditRepositoryPort } from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import type { ReportingAuthorizer } from '@reporting-audit/application/services/reporting-authorizer.js';

describe('ViewInventoryReportsUseCase', () => {
  it('lists inventory report rows with filters', async () => {
    const page = {
      items: [],
      total: 0,
      page: 2,
      limit: 10,
    };
    const repository = {
      listInventoryReport: vi.fn(async () => page),
    } satisfies Pick<
      ReportingAuditRepositoryPort,
      'listInventoryReport'
    >;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as ReportingAuthorizer;
    const useCase = new ViewInventoryReportsUseCase(repository, authorizer);

    await expect(
      useCase.execute(
        { organizationId: 'organization-id', memberId: 'member-id' },
        {
          warehouseId: 'warehouse-id',
          page: 2,
          limit: 10,
        },
      ),
    ).resolves.toBe(page);

    expect(repository.listInventoryReport).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      warehouseId: 'warehouse-id',
      from: undefined,
      to: undefined,
      page: 2,
      limit: 10,
    });
  });
});
