import { describe, expect, it } from 'vitest';
import {
  auditHistorySearchToQuery,
  clearAuditFiltersSearch,
  clearReportFiltersSearch,
  hasAuditFilters,
  hasReportFilters,
  inventoryReportSearchToQuery,
  reportFiltersToQuery,
  reportingSearchSchema,
} from './reporting-search.js';
import {
  auditActorLabel,
  formatAuditPayload,
  formatReportDateTime,
  reportStockStatusLabel,
} from './reporting.forms.js';

const memberId = '0190f1b2-0000-7000-8000-000000000002';
const warehouseId = '0190f1b2-0000-7000-8000-000000000030';

describe('reporting search helpers', () => {
  it('parses valid filters and discards invalid query values', () => {
    const parsed = reportingSearchSchema.parse({
      warehouseId: 'not-a-uuid',
      from: '2026-02-01T09:00:00.000Z',
      page: '2',
      auditMemberName: ' Ada Lovelace ',
      auditAction: ' stock ',
      auditEntityType: ' STOCK_MOVEMENT ',
      auditTo: 'invalid-date',
      auditPage: '3',
    });

    expect(parsed).toEqual({
      warehouseId: undefined,
      from: '2026-02-01T09:00:00.000Z',
      to: undefined,
      page: 2,
      auditMemberName: 'Ada Lovelace',
      auditAction: 'stock',
      auditEntityType: 'STOCK_MOVEMENT',
      auditFrom: undefined,
      auditTo: undefined,
      auditPage: 3,
    });
  });

  it('converts search state into API query parameters', () => {
    const search = reportingSearchSchema.parse({
      warehouseId,
      from: '2026-02-01T09:00:00.000Z',
      to: '2026-02-02T09:00:00.000Z',
      page: '2',
      auditMemberName: 'Ada Lovelace',
      auditAction: 'stock',
      auditEntityType: 'STOCK_MOVEMENT',
      auditPage: '4',
    });

    expect(reportFiltersToQuery(search)).toEqual({
      warehouseId,
      from: '2026-02-01T09:00:00.000Z',
      to: '2026-02-02T09:00:00.000Z',
    });
    expect(inventoryReportSearchToQuery(search)).toEqual({
      warehouseId,
      from: '2026-02-01T09:00:00.000Z',
      to: '2026-02-02T09:00:00.000Z',
      page: 2,
      limit: 20,
    });
    expect(auditHistorySearchToQuery(search)).toEqual({
      memberName: 'Ada Lovelace',
      action: 'stock',
      entityType: 'STOCK_MOVEMENT',
      from: undefined,
      to: undefined,
      page: 4,
      limit: 20,
    });
  });

  it('clears report or audit filters without disturbing the other section', () => {
    const search = reportingSearchSchema.parse({
      warehouseId,
      page: '2',
      auditMemberName: 'Ada Lovelace',
      auditAction: 'stock',
      auditPage: '3',
    });

    expect(hasReportFilters(search)).toBe(true);
    expect(hasAuditFilters(search)).toBe(true);

    expect(clearReportFiltersSearch(search)).toEqual({
      auditMemberName: 'Ada Lovelace',
      auditAction: 'stock',
      auditPage: 3,
    });
    expect(clearAuditFiltersSearch(search)).toEqual({
      warehouseId,
      page: 2,
    });
  });

  it('detects empty filters', () => {
    expect(hasReportFilters({})).toBe(false);
    expect(hasAuditFilters({})).toBe(false);
  });
});

describe('reporting formatting helpers', () => {
  it('formats dates, actors, payloads, and stock status', () => {
    expect(formatReportDateTime(null)).toBe('—');
    expect(formatReportDateTime('not-a-date')).toBe('not-a-date');
    expect(formatReportDateTime('2026-02-01T09:00:00.000Z')).toBe(
      new Date('2026-02-01T09:00:00.000Z').toLocaleString(),
    );

    expect(
      auditActorLabel({ memberId, memberName: 'Ada Lovelace' }),
    ).toBe('Ada Lovelace');
    expect(auditActorLabel({ memberId, memberName: null })).toBe(
      'Unknown member',
    );
    expect(auditActorLabel({ memberId: null, memberName: null })).toBe(
      'System',
    );

    expect(formatAuditPayload(null)).toBe('No data recorded.');
    expect(formatAuditPayload({ quantity: 5 })).toBe(
      JSON.stringify({ quantity: 5 }, null, 2),
    );
    expect(
      formatAuditPayload({
        movementId: memberId,
        quantity: 5,
        message: `Failed for ${memberId}`,
        nested: { productId: memberId, name: 'Widget' },
      }),
    ).toBe(
      JSON.stringify(
        {
          quantity: 5,
          message: 'Failed for [hidden]',
          nested: { name: 'Widget' },
        },
        null,
        2,
      ),
    );
    expect(reportStockStatusLabel(true)).toBe('Low stock');
    expect(reportStockStatusLabel(false)).toBe('Normal');
  });
});
