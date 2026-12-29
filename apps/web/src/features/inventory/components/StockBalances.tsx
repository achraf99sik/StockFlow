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
import { formatDateTime } from '../model/inventory.forms.js';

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
      <div>
        <label htmlFor="stock-balance-product">Product</label>
        <select
          id="stock-balance-product"
          name="productId"
          value={draftProductId}
          onChange={(event) => setDraftProductId(event.target.value)}
        >
          <option value="">All products</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name} ({product.sku})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="stock-balance-warehouse">Warehouse</label>
        <select
          id="stock-balance-warehouse"
          name="warehouseId"
          value={draftWarehouseId}
          onChange={(event) => setDraftWarehouseId(event.target.value)}
        >
          <option value="">All warehouses</option>
          {warehouses.map((warehouse) => (
            <option key={warehouse.id} value={warehouse.id}>
              {warehouse.name} ({warehouse.code})
            </option>
          ))}
        </select>
      </div>

      <button type="submit">Apply filters</button>
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setDraftProductId('');
            setDraftWarehouseId('');
            onSearchChange(clearStockBalancesSearch());
          }}
        >
          Clear filters
        </button>
      )}
    </form>
  );
}

export function StockBalances({
  search,
  onSearchChange,
}: StockBalancesProps) {
  const canReadCatalog = useHasPermission('catalog.read');
  const filters = stockBalancesSearchToQuery(search);
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData();
  const balancesQuery = useQuery(stockBalancesQueryOptions(filters));
  const lowStockQuery = useQuery(lowStockQueryOptions());

  const balances = balancesQuery.data?.items ?? EMPTY_BALANCES;
  const total = balancesQuery.data?.total ?? 0;
  const page = filters.page ?? 1;
  const limit = filters.limit ?? DEFAULT_STOCK_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / limit));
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
    const nextSearch: StockBalancesSearch = { ...search };
    if (nextPage > 1) {
      nextSearch.page = nextPage;
    } else {
      delete nextSearch.page;
    }
    onSearchChange(nextSearch);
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
            <p>
              Showing {(page - 1) * limit + 1}-
              {Math.min(page * limit, total)} of {total} stock balances.
            </p>
            <table>
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} scope="col">
                        {header.isPlaceholder ? null : (
                          <table.FlexRender header={header} />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id}>
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>

            <nav aria-label="Stock balance pages">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                Previous page
              </button>
              <p>
                Page {page} of {totalPages}
              </p>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
              >
                Next page
              </button>
            </nav>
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
