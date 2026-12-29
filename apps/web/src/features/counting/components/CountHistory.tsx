import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { productUnitLabel } from '@catalog/model/catalog.forms.js';
import type {
  CatalogProduct,
  CatalogWarehouse,
} from '@catalog/api/catalog.queries.js';
import { useStockReferenceData } from '@inventory/model/useStockReferenceData.js';
import { formatApiError } from '@shared/api/errors.js';
import {
  previousCountsQueryOptions,
  type CountingSession,
} from '../api/counting.queries.js';
import {
  countingStatusLabel,
  formatCountDateTime,
  formatSignedDecimal,
  itemCountedQuantity,
  itemDifference,
  summarizeCountSession,
  type CountingItem,
} from '../model/counting.forms.js';
import {
  DEFAULT_COUNT_PAGE_SIZE,
  clearCountsSearch,
  countsSearchToQuery,
  type CountsSearch,
} from '../model/counting-search.js';

const countHistoryTableFeatures = tableFeatures({});
const countHistoryColumnHelper = createColumnHelper<
  typeof countHistoryTableFeatures,
  CountingSession
>();
const EMPTY_SESSIONS: CountingSession[] = [];

export interface CountHistoryProps {
  search: CountsSearch;
  onSearchChange: (search: CountsSearch) => void;
}

function productLabel(
  productsById: ReadonlyMap<string, CatalogProduct>,
  productId: string,
): string {
  const product = productsById.get(productId);
  return product ? `${product.name} (${product.sku})` : `Product ${productId}`;
}

function productUnit(
  productsById: ReadonlyMap<string, CatalogProduct>,
  productId: string,
): string {
  const product = productsById.get(productId);
  return product ? productUnitLabel(product.unit) : '';
}

function warehouseLabel(
  warehousesById: ReadonlyMap<string, CatalogWarehouse>,
  warehouseId: string,
): string {
  const warehouse = warehousesById.get(warehouseId);
  return warehouse
    ? `${warehouse.name} (${warehouse.code})`
    : `Warehouse ${warehouseId}`;
}

interface HistoryFiltersProps {
  search: CountsSearch;
  warehouses: readonly CatalogWarehouse[];
  hasFilters: boolean;
  onSearchChange: (search: CountsSearch) => void;
}

function HistoryFilters({
  search,
  warehouses,
  hasFilters,
  onSearchChange,
}: HistoryFiltersProps) {
  const [draftWarehouseId, setDraftWarehouseId] = useState(
    search.warehouseId ?? '',
  );

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearchChange({
          ...(draftWarehouseId ? { warehouseId: draftWarehouseId } : {}),
        });
      }}
    >
      <div>
        <label htmlFor="count-history-warehouse">Warehouse</label>
        <select
          id="count-history-warehouse"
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
            setDraftWarehouseId('');
            onSearchChange(clearCountsSearch());
          }}
        >
          Clear filters
        </button>
      )}
    </form>
  );
}

function CountDetails({
  session,
  productsById,
  warehousesById,
  onClose,
}: {
  session: CountingSession;
  productsById: ReadonlyMap<string, CatalogProduct>;
  warehousesById: ReadonlyMap<string, CatalogWarehouse>;
  onClose: () => void;
}) {
  return (
    <section>
      <h3>Count details: {session.name}</h3>
      <button type="button" onClick={onClose}>
        Close details
      </button>
      <dl>
        <dt>Warehouse</dt>
        <dd>{warehouseLabel(warehousesById, session.warehouseId)}</dd>
        <dt>Status</dt>
        <dd>{countingStatusLabel(session.status)}</dd>
        <dt>Started</dt>
        <dd>
          <time dateTime={session.startedAt ?? session.createdAt}>
            {formatCountDateTime(session.startedAt ?? session.createdAt)}
          </time>
        </dd>
        <dt>Completed</dt>
        <dd>
          {session.completedAt ? (
            <time dateTime={session.completedAt}>
              {formatCountDateTime(session.completedAt)}
            </time>
          ) : (
            '—'
          )}
        </dd>
        <dt>Approved</dt>
        <dd>
          {session.approvedAt ? (
            <time dateTime={session.approvedAt}>
              {formatCountDateTime(session.approvedAt)}
            </time>
          ) : (
            '—'
          )}
        </dd>
        {session.cancelReason && (
          <>
            <dt>Cancellation reason</dt>
            <dd>{session.cancelReason}</dd>
          </>
        )}
      </dl>

      {session.items.length === 0 ? (
        <p>This count had no items.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Snapshot</th>
              <th scope="col">Counted</th>
              <th scope="col">Difference</th>
              <th scope="col">Attempts</th>
            </tr>
          </thead>
          <tbody>
            {session.items.map((item) => (
              <CountDetailItemRow
                key={item.id}
                item={item}
                productsById={productsById}
              />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function CountDetailItemRow({
  item,
  productsById,
}: {
  item: CountingItem;
  productsById: ReadonlyMap<string, CatalogProduct>;
}) {
  const unit = productUnit(productsById, item.productId);
  const counted = itemCountedQuantity(item);
  const difference = itemDifference(item);

  return (
    <tr>
      <td>{productLabel(productsById, item.productId)}</td>
      <td>
        {item.snapshotQuantity}
        {unit ? ` ${unit}` : ''}
      </td>
      <td>
        {counted === null ? 'Not counted' : `${counted}${unit ? ` ${unit}` : ''}`}
      </td>
      <td>
        {difference === null ? '—' : formatSignedDecimal(difference)}
      </td>
      <td>
        {item.attempts.length === 0 ? (
          'No count recorded'
        ) : (
          <ul>
            {item.attempts.map((attempt) => (
              <li key={attempt.id}>
                Attempt #{attempt.attemptNumber}: {attempt.countedQuantity}
                {unit ? ` ${unit}` : ''} —{' '}
                {attempt.isAccepted ? 'Accepted' : 'Superseded'}
                {attempt.notes ? ` — ${attempt.notes}` : ''} (
                <time dateTime={attempt.countedAt}>
                  {formatCountDateTime(attempt.countedAt)}
                </time>
                )
              </li>
            ))}
          </ul>
        )}
      </td>
    </tr>
  );
}

export function CountHistory({ search, onSearchChange }: CountHistoryProps) {
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData('ALL');
  const filters = countsSearchToQuery(search);
  const previousQuery = useQuery(previousCountsQueryOptions(filters));
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );

  const sessions = previousQuery.data?.items ?? EMPTY_SESSIONS;
  const total = previousQuery.data?.total ?? 0;
  const page = filters.page ?? 1;
  const limit = filters.limit ?? DEFAULT_COUNT_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const hasFilters = Boolean(search.warehouseId);

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );
  const warehousesById = useMemo(
    () => new Map(warehouses.map((warehouse) => [warehouse.id, warehouse])),
    [warehouses],
  );

  const columns = useMemo(
    () =>
      countHistoryColumnHelper.columns([
        countHistoryColumnHelper.display({
          id: 'name',
          header: 'Count',
          cell: ({ row }) => row.original.name,
        }),
        countHistoryColumnHelper.display({
          id: 'warehouse',
          header: 'Warehouse',
          cell: ({ row }) =>
            warehouseLabel(warehousesById, row.original.warehouseId),
        }),
        countHistoryColumnHelper.display({
          id: 'status',
          header: 'Status',
          cell: ({ row }) => countingStatusLabel(row.original.status),
        }),
        countHistoryColumnHelper.display({
          id: 'progress',
          header: 'Progress',
          cell: ({ row }) => {
            const summary = summarizeCountSession(row.original);
            return `${summary.recordedItems} of ${summary.totalItems} items`;
          },
        }),
        countHistoryColumnHelper.display({
          id: 'variances',
          header: 'Variances',
          cell: ({ row }) =>
            summarizeCountSession(row.original).varianceCount,
        }),
        countHistoryColumnHelper.display({
          id: 'completed',
          header: 'Completed',
          cell: ({ row }) => formatCountDateTime(row.original.completedAt),
        }),
        countHistoryColumnHelper.display({
          id: 'actions',
          header: 'Actions',
          cell: ({ row }) => (
            <button
              type="button"
              aria-label={`View details for ${row.original.name}`}
              onClick={() => setSelectedSessionId(row.original.id)}
            >
              View details
            </button>
          ),
        }),
      ]),
    [warehousesById],
  );
  const table = useTable({
    features: countHistoryTableFeatures,
    columns,
    data: sessions,
  });

  const selectedSession = sessions.find(
    (session) => session.id === selectedSessionId,
  );

  const goToPage = (nextPage: number) => {
    const nextSearch: CountsSearch = { ...search };
    if (nextPage > 1) {
      nextSearch.page = nextPage;
    } else {
      delete nextSearch.page;
    }
    setSelectedSessionId(null);
    onSearchChange(nextSearch);
  };

  return (
    <section>
      <h2>Previous counts</h2>
      <HistoryFilters
        key={search.warehouseId ?? ''}
        search={search}
        warehouses={warehouses}
        hasFilters={hasFilters}
        onSearchChange={(nextSearch) => {
          setSelectedSessionId(null);
          onSearchChange(nextSearch);
        }}
      />

      {(productsQuery.isError || warehousesQuery.isError) && (
        <p role="alert">
          {formatApiError(
            productsQuery.error ?? warehousesQuery.error,
            'Failed to load count reference data.',
          )}
        </p>
      )}
      {previousQuery.isPending && <p>Loading previous counts...</p>}
      {previousQuery.isError && (
        <p role="alert">
          {formatApiError(
            previousQuery.error,
            'Failed to load previous counts.',
          )}
        </p>
      )}
      {previousQuery.isSuccess && sessions.length === 0 && (
        <p>No completed or cancelled counts found.</p>
      )}
      {previousQuery.isSuccess && sessions.length > 0 && (
        <>
          <p>
            Showing {(page - 1) * limit + 1}-{Math.min(page * limit, total)} of{' '}
            {total} counts.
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

          <nav aria-label="Previous count pages">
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

      {selectedSession && (
        <CountDetails
          session={selectedSession}
          productsById={productsById}
          warehousesById={warehousesById}
          onClose={() => setSelectedSessionId(null)}
        />
      )}
    </section>
  );
}
