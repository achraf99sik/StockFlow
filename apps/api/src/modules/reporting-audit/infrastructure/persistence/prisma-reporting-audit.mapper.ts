import { Prisma } from '@prisma/types/client.js';
import type {
  AuditLogRecord,
  DashboardSummaryRecord,
  InventoryReportRecord,
  RecentMovementRecord,
  StockDistributionRecord,
} from '@reporting-audit/domain/ports/reporting-audit.repository.port.js';

interface DashboardRow {
  totalProducts: number;
  activeProducts: number;
  totalWarehouses: number;
  activeWarehouses: number;
  totalStockQuantity: Prisma.Decimal;
  inventoryValue: Prisma.Decimal;
  lowStockCount: number;
  recentMovements: Array<{
    id: string;
    type: RecentMovementRecord['type'];
    reference: string | null;
    occurredAt: Date;
    createdByMemberId: string;
    createdBy: {
      user: {
        firstName: string;
        lastName: string;
      };
    };
    entries: Array<{ id: string }>;
  }>;
  stockDistribution: Array<{
    warehouseId: string;
    warehouse: {
      code: string;
      name: string;
    };
    quantity: Prisma.Decimal;
  }>;
}

interface InventoryReportRow {
  productId: string;
  product: {
    sku: string;
    name: string;
    reorderLevel: Prisma.Decimal | null;
    unitCost: Prisma.Decimal | null;
  };
  warehouseId: string;
  warehouse: {
    code: string;
    name: string;
  };
  quantity: Prisma.Decimal;
  updatedAt: Date;
}

interface AuditLogRow {
  id: string;
  organizationId: string;
  memberId: string | null;
  member: {
    user: {
      firstName: string;
      lastName: string;
    };
  } | null;
  requestId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: Prisma.JsonValue | null;
  after: Prisma.JsonValue | null;
  metadata: Prisma.JsonValue | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
}

export class PrismaReportingAuditMapper {
  static toDashboard(row: DashboardRow): DashboardSummaryRecord {
    return {
      totalProducts: row.totalProducts,
      activeProducts: row.activeProducts,
      totalWarehouses: row.totalWarehouses,
      activeWarehouses: row.activeWarehouses,
      totalStockQuantity: row.totalStockQuantity.toString(),
      inventoryValue: row.inventoryValue.toString(),
      lowStockCount: row.lowStockCount,
      recentMovements: row.recentMovements.map((movement) => ({
        id: movement.id,
        type: movement.type,
        reference: movement.reference,
        occurredAt: movement.occurredAt,
        createdByMemberId: movement.createdByMemberId,
        createdByName:
          `${movement.createdBy.user.firstName} ${movement.createdBy.user.lastName}`.trim(),
        entryCount: movement.entries.length,
      })),
      stockDistribution: row.stockDistribution.map(
        (distribution): StockDistributionRecord => ({
          warehouseId: distribution.warehouseId,
          warehouseCode: distribution.warehouse.code,
          warehouseName: distribution.warehouse.name,
          quantity: distribution.quantity.toString(),
        }),
      ),
    };
  }

  static toInventoryReport(row: InventoryReportRow): InventoryReportRecord {
    const reorderLevel = row.product.reorderLevel?.toString() ?? null;
    return {
      productId: row.productId,
      productSku: row.product.sku,
      productName: row.product.name,
      warehouseId: row.warehouseId,
      warehouseCode: row.warehouse.code,
      warehouseName: row.warehouse.name,
      quantity: row.quantity.toString(),
      inventoryValue: row.quantity.mul(row.product.unitCost ?? 0).toString(),
      reorderLevel,
      isLowStock:
        reorderLevel !== null && row.quantity.lessThan(reorderLevel),
      updatedAt: row.updatedAt,
    };
  }

  static toAuditLog(row: AuditLogRow): AuditLogRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      memberId: row.memberId,
      memberName: row.member
        ? `${row.member.user.firstName} ${row.member.user.lastName}`.trim()
        : null,
      requestId: row.requestId,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      before: row.before as Record<string, unknown> | null,
      after: row.after as Record<string, unknown> | null,
      metadata: row.metadata as Record<string, unknown> | null,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      createdAt: row.createdAt,
    };
  }
}