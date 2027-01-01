import { useQuery } from '@tanstack/react-query';
import {
  productsQueryOptions,
  warehousesQueryOptions,
  type CatalogProduct,
  type CatalogWarehouse,
  type ProductSearchQuery,
} from '@catalog/api/catalog.queries.js';
import type { CatalogAvailability } from '@catalog/model/product-search.js';

const EMPTY_PRODUCTS: CatalogProduct[] = [];
const EMPTY_WAREHOUSES: CatalogWarehouse[] = [];

const ACTIVE_PRODUCTS_FILTER: ProductSearchQuery = {
  availability: 'ACTIVE',
  page: 1,
  limit: 100,
};

const ALL_PRODUCTS_FILTER: ProductSearchQuery = {
  availability: 'ALL',
  page: 1,
  limit: 100,
};

export function useStockReferenceData(
  availability: CatalogAvailability = 'ACTIVE',
) {
  const productsQuery = useQuery(
    productsQueryOptions(
      availability === 'ALL' ? ALL_PRODUCTS_FILTER : ACTIVE_PRODUCTS_FILTER,
    ),
  );
  const warehousesQuery = useQuery(warehousesQueryOptions());

  return {
    products: productsQuery.data?.items ?? EMPTY_PRODUCTS,
    warehouses: warehousesQuery.data ?? EMPTY_WAREHOUSES,
    productsQuery,
    warehousesQuery,
  };
}
