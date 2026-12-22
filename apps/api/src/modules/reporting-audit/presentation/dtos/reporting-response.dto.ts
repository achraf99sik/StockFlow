import type { StockMovementType } from '@prisma/types/enums.js';

export interface RecentMovementDto {
  id: string;
  type: StockMovementType;
  reference: string | null;
  occurredAt: string;
  createdByMemberId: string;
  createdByName: string;
  entryCount: number;
}

export interface StockDistributionDto {
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  quantity: string;
}

export interface DashboardSummaryDto {
  totalProducts: number;
  activeProducts: number;
  totalWarehouses: number;
  activeWarehouses: number;
  totalStockQuantity: string;
  inventoryValue: string;
  lowStockCount: number;
  recentMovements: RecentMovementDto[];
  stockDistribution: StockDistributionDto[];
}

export interface InventoryReportDto {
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
  updatedAt: string;
}

export interface AuditLogDto {
  id: string;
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
  createdAt: string;
}

export interface ReportingPageDto<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
