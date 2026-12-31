import type { StockMovementType } from '@prisma/types/enums.js';
import type { Page } from '@shared/pagination/page.js';

export const REPORTING_AUDIT_REPOSITORY = Symbol('REPORTING_AUDIT_REPOSITORY');

export interface DashboardSummaryRecord {
  totalProducts: number;
  activeProducts: number;
  totalWarehouses: number;
  activeWarehouses: number;
  totalStockQuantity: string;
  inventoryValue: string;
  lowStockCount: number;
  recentMovements: RecentMovementRecord[];
  stockDistribution: StockDistributionRecord[];
}

export interface RecentMovementRecord {
  id: string;
  type: StockMovementType;
  reference: string | null;
  occurredAt: Date;
  createdByMemberId: string;
  createdByName: string;
  entryCount: number;
}

export interface StockDistributionRecord {
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  quantity: string;
}

export interface InventoryReportRecord {
  productId: string;
  productSku: string;
  productName: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  quantity: string;
  inventoryValue: string;
  reorderLevel: string | null;
  isLowStock: boolean;
  updatedAt: Date;
}

export interface InventoryReportFilter {
  organizationId: string;
  warehouseId?: string;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}

export type ReportingPage<T> = Page<T>;

export interface AuditLogRecord {
  id: string;
  organizationId: string;
  memberId: string | null;
  memberName: string | null;
  requestId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
}

export interface AuditHistoryFilter {
  organizationId: string;
  memberId?: string;
  memberName?: string;
  action?: string;
  entityType?: string;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}

export interface DashboardFilter {
  organizationId: string;
  warehouseId?: string;
  from?: Date;
  to?: Date;
}

export interface ReportingAuditRepositoryPort {
  getDashboard(filter: DashboardFilter): Promise<DashboardSummaryRecord>;
  listInventoryReport(
    filter: InventoryReportFilter,
  ): Promise<ReportingPage<InventoryReportRecord>>;
  listAuditHistory(
    filter: AuditHistoryFilter,
  ): Promise<ReportingPage<AuditLogRecord>>;
}
