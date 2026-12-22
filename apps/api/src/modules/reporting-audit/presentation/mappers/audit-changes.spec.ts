import { describe, expect, it } from 'vitest';
import { toAuditLogDto } from './reporting-response.mapper.js';

describe('Audit changes', () => {
  it('maps before and after snapshots', () => {
    const dto = toAuditLogDto({
      id: 'audit-id',
      organizationId: 'organization-id',
      memberId: 'member-id',
      memberName: 'Administrator',
      requestId: null,
      action: 'organization.configure',
      entityType: 'Organization',
      entityId: 'organization-id',
      before: { name: 'Old name' },
      after: { name: 'New name' },
      metadata: null,
      ipAddress: null,
      userAgent: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    expect(dto.before).toEqual({ name: 'Old name' });
    expect(dto.after).toEqual({ name: 'New name' });
  });
});
