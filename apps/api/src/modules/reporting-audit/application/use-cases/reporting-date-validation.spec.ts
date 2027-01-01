import { describe, expect, it, vi } from 'vitest';
import { ViewDashboardUseCase } from './view-dashboard.use-case.js';
import { ViewInventoryReportsUseCase } from './view-inventory-reports.use-case.js';
import { ViewAuditHistoryUseCase } from './view-audit-history.use-case.js';
import { ExportReportsUseCase } from './export-reports.use-case.js';
import type { ReportingAuditRepositoryPort } from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import type { ReportingAuthorizer } from '@reporting-audit/application/services/reporting-authorizer.js';

const context = { organizationId: 'organization-id', memberId: 'member-id' };
const authorizer = {
  requirePermission: vi.fn(async () => undefined),
} as unknown as ReportingAuthorizer;

function createUseCases() {
  const repository = {
    getDashboard: vi.fn(async () => ({}) as never),
    listInventoryReport: vi.fn(async () => ({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    })),
    listAuditHistory: vi.fn(async () => ({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    })),
  } satisfies Pick<
    ReportingAuditRepositoryPort,
    'getDashboard' | 'listInventoryReport' | 'listAuditHistory'
  >;
  return {
    repository,
    dashboard: new ViewDashboardUseCase(repository, authorizer),
    inventory: new ViewInventoryReportsUseCase(repository, authorizer),
    audit: new ViewAuditHistoryUseCase(repository, authorizer),
    exportReports: new ExportReportsUseCase(repository, authorizer),
  };
}

describe('reporting date validation', () => {
  const from = new Date('2026-02-01T00:00:00.000Z');
  const to = new Date('2026-01-01T00:00:00.000Z');

  it('validates dashboard dates', async () => {
    const { dashboard } = createUseCases();
    await expect(
      dashboard.execute(context, { from: new Date('invalid') }),
    ).rejects.toMatchObject({
      code: 'REPORTING_INVALID_DATE',
      details: { field: 'from' },
    });
    await expect(
      dashboard.execute(context, { to: new Date('invalid') }),
    ).rejects.toMatchObject({
      code: 'REPORTING_INVALID_DATE',
      details: { field: 'to' },
    });
    await expect(dashboard.execute(context, { from, to })).rejects.toMatchObject({
      code: 'REPORTING_INVALID_DATE_RANGE',
      details: { from: from.toISOString(), to: to.toISOString() },
    });
  });

  it('validates inventory report dates', async () => {
    const { inventory } = createUseCases();
    await expect(
      inventory.execute(context, {
        from: new Date('invalid'),
        page: 1,
        limit: 20,
      }),
    ).rejects.toMatchObject({ code: 'REPORTING_INVALID_DATE' });
    await expect(
      inventory.execute(context, { from, to, page: 1, limit: 20 }),
    ).rejects.toMatchObject({ code: 'REPORTING_INVALID_DATE_RANGE' });
  });

  it('validates audit history dates', async () => {
    const { audit } = createUseCases();
    await expect(
      audit.execute(context, {
        to: new Date('invalid'),
        page: 1,
        limit: 20,
      }),
    ).rejects.toMatchObject({
      code: 'REPORTING_INVALID_DATE',
      details: { field: 'to' },
    });
    await expect(
      audit.execute(context, { from, to, page: 1, limit: 20 }),
    ).rejects.toMatchObject({ code: 'REPORTING_INVALID_DATE_RANGE' });
  });

  it('validates export report dates', async () => {
    const { exportReports, repository } = createUseCases();
    await expect(
      exportReports.execute(context, { from: new Date('invalid') }),
    ).rejects.toMatchObject({ code: 'REPORTING_INVALID_DATE' });
    await expect(
      exportReports.execute(context, { to: new Date('invalid') }),
    ).rejects.toMatchObject({ code: 'REPORTING_INVALID_DATE' });
    await expect(
      exportReports.execute(context, { from, to }),
    ).rejects.toMatchObject({ code: 'REPORTING_INVALID_DATE_RANGE' });
    expect(repository.listInventoryReport).not.toHaveBeenCalled();
  });
});
