import {
  CatalogAvailabilitySchema,
  UUIDSchema,
  type InferSchema,
} from '@stockflow/contracts';
import { z } from 'zod';
import type { ProductSearchQuery } from '../api/catalog.queries.js';

export type CatalogAvailability = InferSchema<
  typeof CatalogAvailabilitySchema
>;

export const catalogProductSearchSchema = z.object({
  query: z.string().trim().max(200).optional().catch(undefined),
  categoryId: UUIDSchema.optional().catch(undefined),
  availability: CatalogAvailabilitySchema.optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});

export type CatalogProductSearch = z.infer<typeof catalogProductSearchSchema>;

export const DEFAULT_PRODUCT_PAGE_SIZE = 20;

export function productSearchToQuery(
  search: CatalogProductSearch,
): ProductSearchQuery {
  const query = search.query?.trim();
  return {
    query: query || undefined,
    categoryId: search.categoryId,
    availability: search.availability ?? 'ACTIVE',
    page: search.page ?? 1,
    limit: DEFAULT_PRODUCT_PAGE_SIZE,
  };
}

export function clearProductSearch(): CatalogProductSearch {
  return {};
}
