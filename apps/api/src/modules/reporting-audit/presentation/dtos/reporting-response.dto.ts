import type {
  InferSchema,
  AuditLogSchema,
  DashboardSummarySchema,
  InventoryReportSchema,
  Page,
} from '@stockflow/contracts';

type DashboardSummary = InferSchema<typeof DashboardSummarySchema>;

export type RecentMovementDto = DashboardSummary['recentMovements'][number];
export type StockDistributionDto =
  DashboardSummary['stockDistribution'][number];
export type DashboardSummaryDto = DashboardSummary;
export type InventoryReportDto = InferSchema<typeof InventoryReportSchema>;
export type AuditLogDto = InferSchema<typeof AuditLogSchema>;
export type ReportingPageDto<T> = Page<T>;
