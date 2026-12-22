import { describe, expect, it, vi } from 'vitest';
import { ExportReportsUseCase } from './export-reports.use-case.js';
import type { ReportingAuditRepositoryPort } from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import type { ReportingAuthorizer } from '@reporting-audit/application/services/reporting-authorizer.js';

describe('ExportReportsUseCase', () => {
  it('exports inventory report rows as CSV', async () => {
    const repository = {
      listInventoryReport: vi.fn(async () => ({
        items: [
          {
            productId: 'product-id',
            productSku: 'SKU-1',
            productName: 'Product',
            warehouseId: 'warehouse-id',
            warehouseCode: 'WH-1',
            warehouseName: 'Main',
            quantity: '12',
            inventoryValue: '60',
            reorderLevel: '5',
            isLowStock: false,
            updatedAt: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
        total: 1,
        page: 1,
        limit: 1000,
      })),
    } satisfies Pick<
      ReportingAuditRepositoryPort,
      'listInventoryReport'
    >;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as ReportingAuthorizer;
    const useCase = new ExportReportsUseCase(repository, authorizer);

    const csv = await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      { page: 1, limit: 20 },
    );

    expect(csv).toContain('product_sku,product_name');
    expect(csv).toContain('"SKU-1","Product"');
    expect(csv).toContain('"12","60","5","false"');
  });
});
