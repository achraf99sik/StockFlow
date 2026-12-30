import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import {
  productLabel,
  productUnit,
  warehouseLabel,
} from '@catalog/model/catalog.labels.js';
import type {
  CatalogProduct,
  CatalogWarehouse,
} from '@catalog/api/catalog.queries.js';
import { useStockReferenceData } from '@inventory/model/useStockReferenceData.js';
import { formatApiError } from '@shared/api/errors.js';
import { useIndexById } from '@shared/lib/useIndexById.js';
import { getPageMeta, updatePageSearch } from '@shared/lib/search.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import { DataTable } from '@shared/ui/DataTable.js';
import { FilterActions, FilterSelect } from '@shared/ui/Filters.js';
import { PageSummary } from '@shared/ui/PageSummary.js';
import { Pagination } from '@shared/ui/Pagination.js';
import { TableHeader } from '@shared/ui/TableHeader.js';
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
import { CountSessionSummary } from './CountSessionSummary.js';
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
      <FilterSelect
        id="count-history-warehouse"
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
          setDraftWarehouseId('');
          onSearchChange(clearCountsSearch());
        }}
      />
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
    <section className="border-teal-200 bg-teal-50/40">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h3>Count details: {session.name}</h3>
        <Button type="button" variant="secondary" size="sm" onClick={onClose}>
          Close details
        </Button>
      </header>
      <dl>
        <CountSessionSummary
          session={session}
          warehousesById={warehousesById}
        />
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
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-slate-500">
          This count had no items.
        </p>
      ) : (
        <div className="data-table-wrap">
          <table>
            <TableHeader
              columns={[
                'Product',
                'Snapshot',
                'Counted',
                'Difference',
                'Attempts',
              ]}
            />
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
        </div>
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
      <td className="tabular-nums">
        {item.snapshotQuantity}
        {unit ? ` ${unit}` : ''}
      </td>
      <td className="tabular-nums">
        {counted === null
          ? 'Not counted'
          : `${counted}${unit ? ` ${unit}` : ''}`}
      </td>
      <td>
        {difference === null ? (
          '—'
        ) : (
          <Badge
            tone={
              Number(difference) === 0
                ? 'neutral'
                : Number(difference) > 0
                  ? 'success'
                  : 'warning'
            }
          >
            {formatSignedDecimal(difference)}
          </Badge>
        )}
      </td>
      <td>
        {item.attempts.length === 0 ? (
          <span className="text-slate-400">No count recorded</span>
        ) : (
          <ul className="space-y-1 text-xs leading-5">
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
  const { page, limit, totalPages } = getPageMeta(
    filters,
    total,
    DEFAULT_COUNT_PAGE_SIZE,
  );
  const hasFilters = Boolean(search.warehouseId);

  const productsById = useIndexById(products);
  const warehousesById = useIndexById(warehouses);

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
          cell: ({ row }) => {
            const status = countingStatusLabel(row.original.status);
            return (
              <Badge
                tone={
                  status === 'Completed'
                    ? 'success'
                    : status === 'Cancelled'
                      ? 'danger'
                      : 'info'
                }
              >
                {status}
              </Badge>
            );
          },
        }),
        countHistoryColumnHelper.display({
          id: 'progress',
          header: 'Progress',
          cell: ({ row }) => {
            const summary = summarizeCountSession(row.original);
            return (
              <span className="tabular-nums">
                {summary.recordedItems} of {summary.totalItems} items
              </span>
            );
          },
        }),
        countHistoryColumnHelper.display({
          id: 'variances',
          header: 'Variances',
          cell: ({ row }) => (
            <span className="tabular-nums">
              {summarizeCountSession(row.original).varianceCount}
            </span>
          ),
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
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={`View details for ${row.original.name}`}
              onClick={() => setSelectedSessionId(row.original.id)}
            >
              View details
            </Button>
          ),
        }),
      ]),
    [setSelectedSessionId, warehousesById],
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
    setSelectedSessionId(null);
    onSearchChange(updatePageSearch(search, nextPage));
  };

  return (
    <section>
      <header className="space-y-1">
        <h2>Previous counts</h2>
        <p>Review completed and cancelled counts with their recorded variances.</p>
      </header>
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
      {previousQuery.isPending && (
        <p className="text-slate-500">Loading previous counts...</p>
      )}
      {previousQuery.isError && (
        <p role="alert">
          {formatApiError(
            previousQuery.error,
            'Failed to load previous counts.',
          )}
        </p>
      )}
      {previousQuery.isSuccess && sessions.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500">
          No completed or cancelled counts found.
        </p>
      )}
      {previousQuery.isSuccess && sessions.length > 0 && (
        <>
          <PageSummary page={page} limit={limit} total={total} noun="counts" />
          <DataTable table={table} />

          <Pagination
            ariaLabel="Previous count pages"
            page={page}
            totalPages={totalPages}
            onPageChange={goToPage}
          />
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
