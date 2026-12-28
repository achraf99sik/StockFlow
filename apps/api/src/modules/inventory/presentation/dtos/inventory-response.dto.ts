import type {
  InferSchema,
  InventoryLedgerEntrySchema,
  InventoryMovementSchema,
  InventoryStockBalanceSchema,
  Page,
} from '@stockflow/contracts';

export type InventoryLedgerEntryDto = InferSchema<
  typeof InventoryLedgerEntrySchema
>;
export type InventoryMovementDto = InferSchema<typeof InventoryMovementSchema>;
export type InventoryStockBalanceDto = InferSchema<
  typeof InventoryStockBalanceSchema
>;
export type InventoryPageDto<T> = Page<T>;
