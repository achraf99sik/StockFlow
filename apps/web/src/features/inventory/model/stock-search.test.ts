import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STOCK_PAGE_SIZE,
  stockBalancesSearchSchema,
  stockBalancesSearchToQuery,
  stockMovementsSearchSchema,
  stockMovementsSearchToExportQuery,
  stockMovementsSearchToQuery,
} from './stock-search.js';

describe('stock search helpers', () => {
  it('builds paginated movement history queries with defaults', () => {
    expect(stockMovementsSearchToQuery({})).toEqual({
      from: undefined,
      to: undefined,
      type: undefined,
      productId: undefined,
      warehouseId: undefined,
      page: 1,
      limit: DEFAULT_STOCK_PAGE_SIZE,
    });
    expect(stockMovementsSearchToQuery({ page: 3, type: 'RECEIPT' })).toEqual({
      from: undefined,
      to: undefined,
      type: 'RECEIPT',
      productId: undefined,
      warehouseId: undefined,
      page: 3,
      limit: DEFAULT_STOCK_PAGE_SIZE,
    });
  });

  it('builds balance queries with defaults', () => {
    expect(stockBalancesSearchToQuery({})).toEqual({
      productId: undefined,
      warehouseId: undefined,
      page: 1,
      limit: DEFAULT_STOCK_PAGE_SIZE,
    });
  });

  it('strips pagination from movement export queries', () => {
    expect(
      stockMovementsSearchToExportQuery({
        type: 'ISSUE',
        productId: '0190f1b2-0000-7000-8000-000000000001',
        warehouseId: '0190f1b2-0000-7000-8000-000000000002',
        page: 4,
      }),
    ).toEqual({
      from: undefined,
      to: undefined,
      type: 'ISSUE',
      productId: '0190f1b2-0000-7000-8000-000000000001',
      warehouseId: '0190f1b2-0000-7000-8000-000000000002',
    });
  });

  it('coerces page numbers and drops invalid URL search values', () => {
    expect(stockMovementsSearchSchema.parse({ page: '2' })).toEqual({
      page: 2,
    });
    expect(
      stockMovementsSearchSchema.parse({
        productId: 'not-a-uuid',
        type: 'INVALID',
        from: 'not-a-date',
        page: '0',
      }),
    ).toEqual({
      productId: undefined,
      type: undefined,
      from: undefined,
      page: undefined,
    });
    expect(stockBalancesSearchSchema.parse({ warehouseId: 'bad' })).toEqual({
      warehouseId: undefined,
    });
  });
});
