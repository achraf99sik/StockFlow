import { describe, expect, it } from 'vitest';
import { toAuditLogDto } from './reporting-response.mapper.js';

describe('Audit actor', () => {
  it('maps the actor name for a stock operation', () => {
    const dto = toAuditLogDto({
      id: 'audit-id',
      organizationId: 'organization-id',
      memberId: 'member-id',
      memberName: 'Operator One',
      requestId: null,
      action: 'stock.receipt',
      entityType: 'StockMovement',
      entityId: 'movement-id',
      before: null,
      after: null,
      metadata: null,
      ipAddress: null,
      userAgent: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    expect(dto.memberName).toBe('Operator One');
  });
});
