import { Prisma } from '@prisma/types/client.js';
import type {
  InventoryLedgerEntryRecord,
  InventoryMovementRecord,
  InventoryStockBalanceRecord,
} from '@inventory/domain/ports/inventory.repository.port.js';

interface InventoryEntryRow {
  id: string;
  organizationId: string;
  movementId: string;
  productId: string;
  warehouseId: string;
  delta: Prisma.Decimal;
  balanceAfter: Prisma.Decimal;
  createdAt: Date;
}

interface InventoryMovementRow {
  id: string;
  organizationId: string;
  createdByMemberId: string;
  inventorySessionId: string | null;
  reversalOfId: string | null;
  reversedBy: { id: string } | null;
  type: InventoryMovementRecord['type'];
  reasonCode: InventoryMovementRecord['reasonCode'];
  reversalReason: string | null;
  reference: string | null;
  notes: string | null;
  idempotencyKey: string;
  occurredAt: Date;
  createdAt: Date;
  entries: InventoryEntryRow[];
}

interface InventoryBalanceRow {
  id: string;
  organizationId: string;
  productId: string;
  warehouseId: string;
  quantity: Prisma.Decimal;
  version: number;
  updatedAt: Date;
  product: {
    sku: string;
    name: string;
    unit: string;
    reorderLevel: Prisma.Decimal | null;
  };
  warehouse: {
    code: string;
    name: string;
  };
}

export class PrismaInventoryMapper {
  static toEntry(row: InventoryEntryRow): InventoryLedgerEntryRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      movementId: row.movementId,
      productId: row.productId,
      warehouseId: row.warehouseId,
      delta: row.delta.toString(),
      balanceAfter: row.balanceAfter.toString(),
      createdAt: row.createdAt,
    };
  }

  static toMovement(row: InventoryMovementRow): InventoryMovementRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      createdByMemberId: row.createdByMemberId,
      inventorySessionId: row.inventorySessionId,
      reversalOfId: row.reversalOfId,
      reversedById: row.reversedBy?.id ?? null,
      type: row.type,
      reasonCode: row.reasonCode,
      reversalReason: row.reversalReason,
      reference: row.reference,
      notes: row.notes,
      idempotencyKey: row.idempotencyKey,
      occurredAt: row.occurredAt,
      createdAt: row.createdAt,
      entries: row.entries.map(PrismaInventoryMapper.toEntry),
    };
  }

  static toBalance(row: InventoryBalanceRow): InventoryStockBalanceRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      productId: row.productId,
      warehouseId: row.warehouseId,
      productSku: row.product.sku,
      productName: row.product.name,
      productUnit: row.product.unit,
      warehouseCode: row.warehouse.code,
      warehouseName: row.warehouse.name,
      quantity: row.quantity.toString(),
      reorderLevel: row.product.reorderLevel?.toString() ?? null,
      version: row.version,
      updatedAt: row.updatedAt,
    };
  }
}