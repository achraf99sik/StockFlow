import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useHasPermission } from '@auth/index.js';
import { productUnitLabel } from '@catalog/model/catalog.forms.js';
import { formatApiError } from '@shared/api/errors.js';
import { formatDateTime } from '@shared/lib/format.js';
import { getPageMeta, updatePageSearch } from '@shared/lib/search.js';
import { DataTable } from '@shared/ui/DataTable.js';
import { FilterActions, FilterSelect } from '@shared/ui/Filters.js';
import { PageSummary } from '@shared/ui/PageSummary.js';
import { Pagination } from '@shared/ui/Pagination.js';
import {
  lowStockQueryOptions,
  stockBalancesQueryOptions,
  type InventoryStockBalance,
} from '../api/inventory.queries.js';
import {
  DEFAULT_STOCK_PAGE_SIZE,
  clearStockBalancesSearch,
  stockBalancesSearchToQuery,
  type StockBalancesSearch,
} from '../model/stock-search.js';
import { useStockReferenceData } from '../model/useStockReferenceData.js';

const balanceTableFeatures = tableFeatures({});
const balanceColumnHelper = createColumnHelper<
  typeof balanceTableFeatures,
  InventoryStockBalance
>();
const EMPTY_BALANCES: InventoryStockBalance[] = [];

export interface StockBalancesProps {
  search: StockBalancesSearch;
  onSearchChange: (search: StockBalancesSearch) => void;
}

interface BalanceFiltersProps {
  search: StockBalancesSearch;
  products: ReturnType<typeof useStockReferenceData>['products'];
  warehouses: ReturnType<typeof useStockReferenceData>['warehouses'];
  hasFilters: boolean;
  onSearchChange: (search: StockBalancesSearch) => void;
}

function BalanceFilters({
  search,
  products,
  warehouses,
  hasFilters,
  onSearchChange,
}: BalanceFiltersProps) {
  const [draftProductId, setDraftProductId] = useState(search.productId ?? '');
  const [draftWarehouseId, setDraftWarehouseId] = useState(
    search.warehouseId ?? '',
  );

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearchChange({
          ...(draftProductId ? { productId: draftProductId } : {}),
          ...(draftWarehouseId ? { warehouseId: draftWarehouseId } : {}),
        });
      }}
    >
      <FilterSelect
        id="stock-balance-product"
        name="productId"
        label="Product"
        value={draftProductId}
        onChange={setDraftProductId}
        placeholder="All products"
        options={products.map((product) => ({
          value: product.id,
          label: `${product.name} (${product.sku})`,
        }))}
      />

      <FilterSelect
        id="stock-balance-warehouse"
        name="warehouseId"
        label="Warehouse"
        value={draftWarehouseId}
        onChange={setDraftWarehouseId}
        placeholder="All warehouses"
        options={warehouses.map((warehouse) => ({
          value: warehouse.id,
          label: `${warehouse.name} (${warehouse.code})`,
        }))}
      />

      <FilterActions
        hasFilters={hasFilters}
        onClear={() => {
          setDraftProductId('');
          setDraftWarehouseId('');
          onSearchChange(clearStockBalancesSearch());
        }}
      />
    </form>
  );
}

export function StockBalances({ search, onSearchChange }: StockBalancesProps) {
  const canReadCatalog = useHasPermission('catalog.read');
  const filters = stockBalancesSearchToQuery(search);
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData();
  const balancesQuery = useQuery(stockBalancesQueryOptions(filters));
  const lowStockQuery = useQuery(lowStockQueryOptions());

  const balances = balancesQuery.data?.items ?? EMPTY_BALANCES;
  const total = balancesQuery.data?.total ?? 0;
  const { page, limit, totalPages } = getPageMeta(
    filters,
    total,
    DEFAULT_STOCK_PAGE_SIZE,
  );
  const hasFilters = Boolean(search.productId || search.warehouseId);

  const columns = useMemo(
    () =>
      balanceColumnHelper.columns([
        balanceColumnHelper.display({
          id: 'product',
          header: 'Product',
          cell: ({ row }) =>
            canReadCatalog ? (
              <Link
                to="/catalog/products/$productId"
                params={{ productId: row.original.productId }}
              >
                {row.original.productName}
              </Link>
            ) : (
              row.original.productName
            ),
        }),
        balanceColumnHelper.display({
          id: 'sku',
          header: 'SKU',
          cell: ({ row }) => <code>{row.original.productSku}</code>,
        }),
        balanceColumnHelper.display({
          id: 'warehouse',
          header: 'Warehouse',
          cell: ({ row }) => (
            <>
              {row.original.warehouseName}{' '}
              <code>{row.original.warehouseCode}</code>
            </>
          ),
        }),
        balanceColumnHelper.display({
          id: 'quantity',
          header: 'Quantity',
          cell: ({ row }) => row.original.quantity,
        }),
        balanceColumnHelper.display({
          id: 'unit',
          header: 'Unit',
          cell: ({ row }) => productUnitLabel(row.original.productUnit),
        }),
        balanceColumnHelper.display({
          id: 'reorderLevel',
          header: 'Reorder level',
          cell: ({ row }) => row.original.reorderLevel ?? '—',
        }),
        balanceColumnHelper.display({
          id: 'updatedAt',
          header: 'Updated',
          cell: ({ row }) => (
            <time dateTime={row.original.updatedAt}>
              {formatDateTime(row.original.updatedAt)}
            </time>
          ),
        }),
      ]),
    [canReadCatalog],
  );
  const table = useTable({
    features: balanceTableFeatures,
    columns,
    data: balances,
  });

  const goToPage = (nextPage: number) => {
    onSearchChange(updatePageSearch(search, nextPage));
  };

  return (
    <>
      <section>
        <h2>Stock balances</h2>
        <BalanceFilters
          key={`${search.productId ?? ''}|${search.warehouseId ?? ''}`}
          search={search}
          products={products}
          warehouses={warehouses}
          hasFilters={hasFilters}
          onSearchChange={onSearchChange}
        />

        {(productsQuery.isError || warehousesQuery.isError) && (
          <p role="alert">
            {formatApiError(
              productsQuery.error ?? warehousesQuery.error,
              'Failed to load filter options.',
            )}
          </p>
        )}
        {balancesQuery.isPending && <p>Loading stock balances...</p>}
        {balancesQuery.isError && (
          <p role="alert">
            {formatApiError(
              balancesQuery.error,
              'Failed to load stock balances.',
            )}
          </p>
        )}
        {balancesQuery.isSuccess && balances.length === 0 && (
          <p>No stock balances found.</p>
        )}
        {balancesQuery.isSuccess && balances.length > 0 && (
          <>
            <PageSummary
              page={page}
              limit={limit}
              total={total}
              noun="stock balances"
            />
            <DataTable table={table} />

            <Pagination
              ariaLabel="Stock balance pages"
              page={page}
              totalPages={totalPages}
              onPageChange={goToPage}
            />
          </>
        )}
      </section>

      <section>
        <h2>Low stock alerts</h2>
        {lowStockQuery.isPending && <p>Loading low stock alerts...</p>}
        {lowStockQuery.isError && (
          <p role="alert">
            {formatApiError(
              lowStockQuery.error,
              'Failed to load low stock alerts.',
            )}
          </p>
        )}
        {lowStockQuery.isSuccess && lowStockQuery.data.length === 0 && (
          <p>No low stock alerts.</p>
        )}
        {lowStockQuery.isSuccess && lowStockQuery.data.length > 0 && (
          <ul>
            {lowStockQuery.data.map((balance) => (
              <li key={balance.id}>
                <strong>{balance.productName}</strong> (
                <code>{balance.productSku}</code>) at {balance.warehouseName}:{' '}
                {balance.quantity} {productUnitLabel(balance.productUnit)}
                {balance.reorderLevel && (
                  <> — reorder level {balance.reorderLevel}</>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
