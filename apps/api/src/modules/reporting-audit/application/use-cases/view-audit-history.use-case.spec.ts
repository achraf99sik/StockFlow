import { describe, expect, it, vi } from 'vitest';
import { ViewAuditHistoryUseCase } from './view-audit-history.use-case.js';
import type { ReportingAuditRepositoryPort } from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import type { ReportingAuthorizer } from '@reporting-audit/application/services/reporting-authorizer.js';

describe('ViewAuditHistoryUseCase', () => {
  it('filters audit history by user, action, entity, and date', async () => {
    const page = {
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    };
    const repository = {
      listAuditHistory: vi.fn(async () => page),
    } satisfies Pick<ReportingAuditRepositoryPort, 'listAuditHistory'>;
    const authorizer = {
      requirePermission: vi.fn(async () => undefined),
    } as unknown as ReportingAuthorizer;
    const useCase = new ViewAuditHistoryUseCase(repository, authorizer);
    const from = new Date('2026-01-01T00:00:00.000Z');
    const to = new Date('2026-01-31T00:00:00.000Z');

    await useCase.execute(
      { organizationId: 'organization-id', memberId: 'member-id' },
      {
        memberId: 'actor-id',
        memberName: 'Ada Lovelace',
        action: 'stock',
        entityType: 'movement',
        from,
        to,
        page: 1,
        limit: 20,
      },
    );

    expect(repository.listAuditHistory).toHaveBeenCalledWith({
      organizationId: 'organization-id',
      memberId: 'actor-id',
      memberName: 'Ada Lovelace',
      action: 'stock',
      entityType: 'movement',
      from,
      to,
      page: 1,
      limit: 20,
    });
  });
});
