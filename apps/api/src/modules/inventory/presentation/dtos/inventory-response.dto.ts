import type {
  AdjustmentReason,
  StockMovementType,
} from '@prisma/types/enums.js';

export interface InventoryLedgerEntryDto {
  id: string;
  productId: string;
  warehouseId: string;
  delta: string;
  balanceAfter: string;
  createdAt: string;
}

export interface InventoryMovementDto {
  id: string;
  createdByMemberId: string;
  reversalOfId: string | null;
  reversedById: string | null;
  type: StockMovementType;
  reasonCode: AdjustmentReason | null;
  reversalReason: string | null;
  reference: string | null;
  notes: string | null;
  idempotencyKey: string;
  occurredAt: string;
  createdAt: string;
  entries: InventoryLedgerEntryDto[];
}

export interface InventoryStockBalanceDto {
  id: string;
  productId: string;
  warehouseId: string;
  productSku: string;
  productName: string;
  productUnit: string;
  warehouseCode: string;
  warehouseName: string;
  quantity: string;
  reorderLevel: string | null;
  version: number;
  updatedAt: string;
}

export interface InventoryPageDto<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
