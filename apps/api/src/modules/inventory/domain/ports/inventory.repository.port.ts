import type {
  AdjustmentReason,
  StockMovementType,
} from '@prisma/types/enums.js';

export const INVENTORY_REPOSITORY = Symbol('INVENTORY_REPOSITORY');

export interface InventoryLedgerEntryRecord {
  id: string;
  organizationId: string;
  movementId: string;
  productId: string;
  warehouseId: string;
  delta: string;
  balanceAfter: string;
  createdAt: Date;
}

export interface InventoryMovementRecord {
  id: string;
  organizationId: string;
  createdByMemberId: string;
  inventorySessionId: string | null;
  reversalOfId: string | null;
  reversedById: string | null;
  type: StockMovementType;
  reasonCode: AdjustmentReason | null;
  reversalReason: string | null;
  reference: string | null;
  notes: string | null;
  idempotencyKey: string;
  occurredAt: Date;
  createdAt: Date;
  entries: InventoryLedgerEntryRecord[];
}

export interface InventoryStockBalanceRecord {
  id: string;
  organizationId: string;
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
  updatedAt: Date;
}

export interface InventoryPage<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface PostInventoryMovementInput {
  organizationId: string;
  createdByMemberId: string;
  type: StockMovementType;
  reasonCode?: AdjustmentReason;
  reversalOfId?: string;
  reversalReason?: string;
  reference?: string;
  notes?: string;
  idempotencyKey: string;
  occurredAt?: Date;
  entries: Array<{
    productId: string;
    warehouseId: string;
    delta: string;
  }>;
}

export interface ListStockBalancesFilter {
  organizationId: string;
  productId?: string;
  warehouseId?: string;
  page: number;
  limit: number;
}

export interface ListMovementHistoryFilter {
  organizationId: string;
  from?: Date;
  to?: Date;
  type?: StockMovementType;
  productId?: string;
  warehouseId?: string;
  page: number;
  limit: number;
}

export interface InventoryRepositoryPort {
  postMovement(
    input: PostInventoryMovementInput,
  ): Promise<InventoryMovementRecord>;
  findMovementById(
    organizationId: string,
    movementId: string,
  ): Promise<InventoryMovementRecord | null>;
  findMovementByIdempotencyKey(
    organizationId: string,
    idempotencyKey: string,
  ): Promise<InventoryMovementRecord | null>;
  listStockBalances(
    filter: ListStockBalancesFilter,
  ): Promise<InventoryPage<InventoryStockBalanceRecord>>;
  listMovementHistory(
    filter: ListMovementHistoryFilter,
  ): Promise<InventoryPage<InventoryMovementRecord>>;
  listLowStock(
    organizationId: string,
  ): Promise<InventoryStockBalanceRecord[]>;
}