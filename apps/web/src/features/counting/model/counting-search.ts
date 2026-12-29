import { UUIDSchema } from '@stockflow/contracts';
import { z } from 'zod';
import type { PreviousCountsQuery } from '../api/counting.queries.js';

export const DEFAULT_COUNT_PAGE_SIZE = 20;

export const countsSearchSchema = z.object({
  warehouseId: UUIDSchema.optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});
export type CountsSearch = z.infer<typeof countsSearchSchema>;

export function countsSearchToQuery(
  search: CountsSearch,
): PreviousCountsQuery {
  return {
    warehouseId: search.warehouseId,
    page: search.page ?? 1,
    limit: DEFAULT_COUNT_PAGE_SIZE,
  };
}

export function clearCountsSearch(): CountsSearch {
  return {};
}
