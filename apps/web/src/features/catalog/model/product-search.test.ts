import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PRODUCT_PAGE_SIZE,
  catalogProductSearchSchema,
  productSearchToQuery,
} from './product-search.js';

describe('catalog product search', () => {
  it('normalizes search params into API filters with defaults', () => {
    expect(productSearchToQuery({})).toEqual({
      query: undefined,
      categoryId: undefined,
      availability: 'ACTIVE',
      page: 1,
      limit: DEFAULT_PRODUCT_PAGE_SIZE,
    });
  });

  it('keeps explicit filters and pagination', () => {
    expect(
      productSearchToQuery({
        query: ' widget ',
        categoryId: '0190f1b2-0000-7000-8000-000000000001',
        availability: 'ALL',
        page: 2,
      }),
    ).toEqual({
      query: 'widget',
      categoryId: '0190f1b2-0000-7000-8000-000000000001',
      availability: 'ALL',
      page: 2,
      limit: DEFAULT_PRODUCT_PAGE_SIZE,
    });
  });

  it('coerces page numbers and falls back on invalid URL search values', () => {
    expect(catalogProductSearchSchema.parse({ page: '3' })).toEqual({
      page: 3,
    });
    expect(
      catalogProductSearchSchema.parse({
        query: 123,
        categoryId: 'not-a-uuid',
        availability: 'INVALID',
        page: '0',
      }),
    ).toEqual({
      query: undefined,
      categoryId: undefined,
      availability: undefined,
      page: undefined,
    });
  });
});
