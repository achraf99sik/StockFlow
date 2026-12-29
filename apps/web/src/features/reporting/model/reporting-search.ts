import { UUIDSchema } from '@stockflow/contracts';
import { z } from 'zod';
import type {
  AuditHistoryQuery,
  DashboardQuery,
  InventoryReportQuery,
} from '../api/reporting.queries.js';

export const DEFAULT_REPORT_PAGE_SIZE = 20;

const optionalDateTime = z.iso
  .datetime({ offset: true })
  .optional()
  .catch(undefined);

const optionalTextFilter = z
  .string()
  .trim()
  .max(100, 'Filter must be 100 characters or fewer.')
  .transform((value) => (value ? value : undefined))
  .optional()
  .catch(undefined);

export const reportingSearchSchema = z.object({
  warehouseId: UUIDSchema.optional().catch(undefined),
  from: optionalDateTime,
  to: optionalDateTime,
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  auditMemberId: UUIDSchema.optional().catch(undefined),
  auditAction: optionalTextFilter,
  auditEntityType: optionalTextFilter,
  auditFrom: optionalDateTime,
  auditTo: optionalDateTime,
  auditPage: z.coerce.number().int().min(1).optional().catch(undefined),
});
export type ReportingSearch = z.infer<typeof reportingSearchSchema>;

export function reportFiltersToQuery(
  search: ReportingSearch,
): DashboardQuery {
  return {
    warehouseId: search.warehouseId,
    from: search.from,
    to: search.to,
  };
}

export function inventoryReportSearchToQuery(
  search: ReportingSearch,
): InventoryReportQuery {
  return {
    ...reportFiltersToQuery(search),
    page: search.page ?? 1,
    limit: DEFAULT_REPORT_PAGE_SIZE,
  };
}

export function auditHistorySearchToQuery(
  search: ReportingSearch,
): AuditHistoryQuery {
  return {
    memberId: search.auditMemberId,
    action: search.auditAction,
    entityType: search.auditEntityType,
    from: search.auditFrom,
    to: search.auditTo,
    page: search.auditPage ?? 1,
    limit: DEFAULT_REPORT_PAGE_SIZE,
  };
}

export function hasReportFilters(search: ReportingSearch): boolean {
  return Boolean(search.warehouseId || search.from || search.to);
}

export function hasAuditFilters(search: ReportingSearch): boolean {
  return Boolean(
    search.auditMemberId ||
      search.auditAction ||
      search.auditEntityType ||
      search.auditFrom ||
      search.auditTo,
  );
}

export function clearReportFiltersSearch(
  search: ReportingSearch,
): ReportingSearch {
  const next: ReportingSearch = { ...search };
  delete next.warehouseId;
  delete next.from;
  delete next.to;
  delete next.page;
  return next;
}

export function clearAuditFiltersSearch(
  search: ReportingSearch,
): ReportingSearch {
  const next: ReportingSearch = { ...search };
  delete next.auditMemberId;
  delete next.auditAction;
  delete next.auditEntityType;
  delete next.auditFrom;
  delete next.auditTo;
  delete next.auditPage;
  return next;
}
