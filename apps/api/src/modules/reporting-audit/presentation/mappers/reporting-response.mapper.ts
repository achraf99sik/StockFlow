import type {
  AuditLogRecord,
  DashboardSummaryRecord,
  InventoryReportRecord,
  ReportingPage,
} from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';
import type {
  AuditLogDto,
  DashboardSummaryDto,
  InventoryReportDto,
  ReportingPageDto,
} from '../dtos/reporting-response.dto.js';

export function toDashboardSummaryDto(
  dashboard: DashboardSummaryRecord,
): DashboardSummaryDto {
  return {
    totalProducts: dashboard.totalProducts,
    activeProducts: dashboard.activeProducts,
    totalWarehouses: dashboard.totalWarehouses,
    activeWarehouses: dashboard.activeWarehouses,
    totalStockQuantity: dashboard.totalStockQuantity,
    inventoryValue: dashboard.inventoryValue,
    lowStockCount: dashboard.lowStockCount,
    recentMovements: dashboard.recentMovements.map((movement) => ({
      id: movement.id,
      type: movement.type,
      reference: movement.reference,
      occurredAt: movement.occurredAt.toISOString(),
      createdByMemberId: movement.createdByMemberId,
      createdByName: movement.createdByName,
      entryCount: movement.entryCount,
    })),
    stockDistribution: dashboard.stockDistribution.map((distribution) => ({
      warehouseId: distribution.warehouseId,
      warehouseCode: distribution.warehouseCode,
      warehouseName: distribution.warehouseName,
      quantity: distribution.quantity,
    })),
  };
}

export function toInventoryReportDto(
  report: InventoryReportRecord,
): InventoryReportDto {
  return {
    productId: report.productId,
    productSku: report.productSku,
    productName: report.productName,
    warehouseId: report.warehouseId,
    warehouseCode: report.warehouseCode,
    warehouseName: report.warehouseName,
    quantity: report.quantity,
    inventoryValue: report.inventoryValue,
    reorderLevel: report.reorderLevel,
    isLowStock: report.isLowStock,
    updatedAt: report.updatedAt.toISOString(),
  };
}

export function toInventoryReportPageDto(
  page: ReportingPage<InventoryReportRecord>,
): ReportingPageDto<InventoryReportDto> {
  return {
    items: page.items.map(toInventoryReportDto),
    total: page.total,
    page: page.page,
    limit: page.limit,
  };
}

export function toAuditLogDto(audit: AuditLogRecord): AuditLogDto {
  return {
    id: audit.id,
    memberId: audit.memberId,
    memberName: audit.memberName,
    requestId: audit.requestId,
    action: audit.action,
    entityType: audit.entityType,
    entityId: audit.entityId,
    before: audit.before,
    after: audit.after,
    metadata: audit.metadata,
    ipAddress: audit.ipAddress,
    userAgent: audit.userAgent,
    createdAt: audit.createdAt.toISOString(),
  };
}

export function toAuditLogPageDto(
  page: ReportingPage<AuditLogRecord>,
): ReportingPageDto<AuditLogDto> {
  return {
    items: page.items.map(toAuditLogDto),
    total: page.total,
    page: page.page,
    limit: page.limit,
  };
}
