import type {
  InventoryMovementRecord,
  InventoryPage,
  InventoryStockBalanceRecord,
} from '@inventory/domain/ports/inventory.repository.port.js';
import type {
  InventoryMovementDto,
  InventoryPageDto,
  InventoryStockBalanceDto,
} from '../dtos/inventory-response.dto.js';

export function toInventoryMovementDto(
  movement: InventoryMovementRecord,
): InventoryMovementDto {
  return {
    id: movement.id,
    createdByMemberId: movement.createdByMemberId,
    reversalOfId: movement.reversalOfId,
    reversedById: movement.reversedById,
    type: movement.type,
    reasonCode: movement.reasonCode,
    reversalReason: movement.reversalReason,
    reference: movement.reference,
    notes: movement.notes,
    idempotencyKey: movement.idempotencyKey,
    occurredAt: movement.occurredAt.toISOString(),
    createdAt: movement.createdAt.toISOString(),
    entries: movement.entries.map((entry) => ({
      id: entry.id,
      productId: entry.productId,
      warehouseId: entry.warehouseId,
      delta: entry.delta,
      balanceAfter: entry.balanceAfter,
      createdAt: entry.createdAt.toISOString(),
    })),
  };
}

export function toInventoryStockBalanceDto(
  balance: InventoryStockBalanceRecord,
): InventoryStockBalanceDto {
  return {
    id: balance.id,
    productId: balance.productId,
    warehouseId: balance.warehouseId,
    productSku: balance.productSku,
    productName: balance.productName,
    productUnit: balance.productUnit,
    warehouseCode: balance.warehouseCode,
    warehouseName: balance.warehouseName,
    quantity: balance.quantity,
    reorderLevel: balance.reorderLevel,
    version: balance.version,
    updatedAt: balance.updatedAt.toISOString(),
  };
}

export function toInventoryMovementPageDto(
  page: InventoryPage<InventoryMovementRecord>,
): InventoryPageDto<InventoryMovementDto> {
  return {
    items: page.items.map(toInventoryMovementDto),
    total: page.total,
    page: page.page,
    limit: page.limit,
  };
}

export function toInventoryBalancePageDto(
  page: InventoryPage<InventoryStockBalanceRecord>,
): InventoryPageDto<InventoryStockBalanceDto> {
  return {
    items: page.items.map(toInventoryStockBalanceDto),
    total: page.total,
    page: page.page,
    limit: page.limit,
  };
}
