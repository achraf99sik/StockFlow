import {
  apiContract,
  type ApiQueryOf,
  type ApiResponseOf,
  type AuditLogSchema,
  type DashboardSummarySchema,
  type InferSchema,
  type InventoryReportSchema,
} from '@stockflow/contracts';
import { queryOptions, useMutation } from '@tanstack/react-query';
import { api } from '@shared/api/index.js';

export type DashboardSummary = InferSchema<typeof DashboardSummarySchema>;
export type InventoryReport = InferSchema<typeof InventoryReportSchema>;
export type AuditLog = InferSchema<typeof AuditLogSchema>;

export type DashboardQuery = ApiQueryOf<
  typeof apiContract.reporting.dashboard
>;
export type InventoryReportQuery = ApiQueryOf<
  typeof apiContract.reporting.inventory
>;
export type AuditHistoryQuery = ApiQueryOf<
  typeof apiContract.reporting.audit
>;
export type InventoryReportPage = ApiResponseOf<
  typeof apiContract.reporting.inventory
>;
export type AuditHistoryPage = ApiResponseOf<
  typeof apiContract.reporting.audit
>;
export type ExportInventoryReportQuery = ApiQueryOf<
  typeof apiContract.reporting.exportInventory
>;

export const reportingKeys = {
  all: ['reporting'] as const,
  dashboard: () => [...reportingKeys.all, 'dashboard'] as const,
  dashboardSummary: (filters: DashboardQuery) =>
    [...reportingKeys.dashboard(), filters] as const,
  inventoryReports: () => [...reportingKeys.all, 'inventory'] as const,
  inventoryReportList: (filters: InventoryReportQuery) =>
    [...reportingKeys.inventoryReports(), 'list', filters] as const,
  auditHistory: () => [...reportingKeys.all, 'audit'] as const,
  auditHistoryList: (filters: AuditHistoryQuery) =>
    [...reportingKeys.auditHistory(), 'list', filters] as const,
};

export const dashboardQueryOptions = (filters: DashboardQuery = {}) =>
  queryOptions({
    queryKey: reportingKeys.dashboardSummary(filters),
    queryFn: ({ signal }) =>
      api.request(apiContract.reporting.dashboard, {
        query: filters,
        signal,
      }),
  });

export const inventoryReportsQueryOptions = (
  filters: InventoryReportQuery,
) =>
  queryOptions({
    queryKey: reportingKeys.inventoryReportList(filters),
    queryFn: ({ signal }) =>
      api.request(apiContract.reporting.inventory, {
        query: filters,
        signal,
      }),
  });

export const auditHistoryQueryOptions = (filters: AuditHistoryQuery) =>
  queryOptions({
    queryKey: reportingKeys.auditHistoryList(filters),
    queryFn: ({ signal }) =>
      api.request(apiContract.reporting.audit, {
        query: filters,
        signal,
      }),
  });

export function useExportInventoryReportMutation() {
  return useMutation({
    mutationFn: (query: ExportInventoryReportQuery) =>
      api.request(apiContract.reporting.exportInventory, { query }),
  });
}
