import { describe, expect, it, vi } from 'vitest';
import { ViewAuditHistoryUseCase } from './view-audit-history.use-case.js';
import type { ReportingAuditRepositoryPort } from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import type { ReportingAuthorizer } from '@reporting-audit/application/services/reporting-authorizer.js';

describe('Audit rejected synchronization', () => {
  it('filters audit history to rejected sync operations', async () => {
    const repository = {
      listAuditHistory: vi.fn(async () => ({
        items: [],
        total: 0,
        page: 1,
        limit: 20,
      })),
    } satisfies Pick<ReportingAuditRepositoryPort, 'listAuditHistory'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as ReportingAuthorizer;
    const useCase = new ViewAuditHistoryUseCase(repository, authorizer);

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        action: 'sync.rejected',
        page: 1,
        limit: 20,
      },
    );

    expect(repository.listAuditHistory).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      memberId: undefined,
      memberName: undefined,
      action: 'sync.rejected',
      entityType: undefined,
      from: undefined,
      to: undefined,
      page: 1,
      limit: 20,
    });
  });
});
