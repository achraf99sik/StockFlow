import {
  StockMovementTypeSchema,
  UUIDSchema,
} from '@stockflow/contracts';
import { z } from 'zod';
import type {
  MovementHistoryQuery,
  StockBalancesQuery,
} from '../api/inventory.queries.js';

export const DEFAULT_STOCK_PAGE_SIZE = 20;

export const stockBalancesSearchSchema = z.object({
  productId: UUIDSchema.optional().catch(undefined),
  warehouseId: UUIDSchema.optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});
export type StockBalancesSearch = z.infer<typeof stockBalancesSearchSchema>;

export const stockMovementsSearchSchema = z.object({
  from: z.iso
    .datetime({ offset: true })
    .optional()
    .catch(undefined),
  to: z.iso
    .datetime({ offset: true })
    .optional()
    .catch(undefined),
  type: StockMovementTypeSchema.optional().catch(undefined),
  productId: UUIDSchema.optional().catch(undefined),
  warehouseId: UUIDSchema.optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});
export type StockMovementsSearch = z.infer<typeof stockMovementsSearchSchema>;

export function stockBalancesSearchToQuery(
  search: StockBalancesSearch,
): StockBalancesQuery {
  return {
    productId: search.productId,
    warehouseId: search.warehouseId,
    page: search.page ?? 1,
    limit: DEFAULT_STOCK_PAGE_SIZE,
  };
}

export function stockMovementsSearchToQuery(
  search: StockMovementsSearch,
): MovementHistoryQuery {
  return {
    from: search.from,
    to: search.to,
    type: search.type,
    productId: search.productId,
    warehouseId: search.warehouseId,
    page: search.page ?? 1,
    limit: DEFAULT_STOCK_PAGE_SIZE,
  };
}

export function clearStockBalancesSearch(): StockBalancesSearch {
  return {};
}

export function clearStockMovementsSearch(): StockMovementsSearch {
  return {};
}
