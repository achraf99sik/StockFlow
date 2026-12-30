import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useHasPermission } from '@auth/index.js';
import { productLabel, productUnit } from '@catalog/model/catalog.labels.js';
import { useStockReferenceData } from '@inventory/model/useStockReferenceData.js';
import { formatApiError } from '@shared/api/errors.js';
import { useIndexById } from '@shared/lib/useIndexById.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import { DataTable } from '@shared/ui/DataTable.js';
import {
  countDifferencesQueryOptions,
  useApproveInventoryCountMutation,
  type CountingAttempt,
  type CountingSession,
} from '../api/counting.queries.js';
import {
  formatSignedDecimal,
  itemCountedQuantity,
  itemDifference,
  summarizeCountSession,
  type CountingItem,
} from '../model/counting.forms.js';
import { CancelCountForm } from './CancelCountForm.js';
import { CountSessionSummary } from './CountSessionSummary.js';
import { RecordQuantityForm } from './RecordQuantityForm.js';

const countItemTableFeatures = tableFeatures({});
const countItemColumnHelper = createColumnHelper<
  typeof countItemTableFeatures,
  CountingItem
>();

export interface ActiveInventoryCountProps {
  session: CountingSession;
  onAttemptRecorded: (attempt: CountingAttempt) => void;
  onApproved: () => void;
  onCancelled: () => void;
}

export function ActiveInventoryCount({
  session,
  onAttemptRecorded,
  onApproved,
  onCancelled,
}: ActiveInventoryCountProps) {
  const canWrite = useHasPermission('counting.write');
  const canApprove = useHasPermission('counting.approve');
  const { products, warehouses, productsQuery, warehousesQuery } =
    useStockReferenceData('ALL');
  const differencesQuery = useQuery(countDifferencesQueryOptions(session.id));
  const approveMutation = useApproveInventoryCountMutation();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showCancel, setShowCancel] = useState(false);
  const [showApproveConfirm, setShowApproveConfirm] = useState(false);

  const productsById = useIndexById(products);
  const warehousesById = useIndexById(warehouses);

  const summary = useMemo(() => summarizeCountSession(session), [session]);
  const differences = differencesQuery.data ?? [];
  const differenceVarianceCount = differences.filter(
    (difference) => Number(difference.difference) !== 0,
  ).length;

  const selectedItem = selectedItemId
    ? (session.items.find((item) => item.id === selectedItemId) ?? null)
    : null;

  const columns = useMemo(
    () =>
      countItemColumnHelper.columns([
        countItemColumnHelper.display({
          id: 'product',
          header: 'Product',
          cell: ({ row }) => productLabel(productsById, row.original.productId),
        }),
        countItemColumnHelper.display({
          id: 'snapshot',
          header: 'Snapshot',
          cell: ({ row }) => {
            const unit = productUnit(productsById, row.original.productId);
            return (
              <span className="tabular-nums">
                {row.original.snapshotQuantity}
                {unit ? ` ${unit}` : ''}
              </span>
            );
          },
        }),
        countItemColumnHelper.display({
          id: 'counted',
          header: 'Counted',
          cell: ({ row }) => {
            const counted = itemCountedQuantity(row.original);
            if (counted === null) {
              return <span className="text-slate-400">Not counted</span>;
            }
            const unit = productUnit(productsById, row.original.productId);
            return (
              <span className="font-medium tabular-nums text-slate-900">
                {counted}
                {unit ? ` ${unit}` : ''}
              </span>
            );
          },
        }),
        countItemColumnHelper.display({
          id: 'difference',
          header: 'Difference',
          cell: ({ row }) => {
            const difference = itemDifference(row.original);
            if (difference === null) return '—';
            const numeric = Number(difference);
            return (
              <Badge
                tone={
                  numeric === 0 ? 'neutral' : numeric > 0 ? 'success' : 'warning'
                }
              >
                {formatSignedDecimal(difference)}
              </Badge>
            );
          },
        }),
        countItemColumnHelper.display({
          id: 'attempts',
          header: 'Attempts',
          cell: ({ row }) => row.original.attempts.length,
        }),
        ...(canWrite
          ? [
              countItemColumnHelper.display({
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => {
                  const item = row.original;
                  const label = productLabel(productsById, item.productId);
                  const counted = itemCountedQuantity(item) !== null;
                  return (
                    <Button
                      type="button"
                      variant={counted ? 'secondary' : 'primary'}
                      size="sm"
                      aria-label={`Record count for ${label}`}
                      onClick={() => {
                        setFeedback(null);
                        setSelectedItemId(item.id);
                        setShowCancel(false);
                        setShowApproveConfirm(false);
                      }}
                    >
                      {counted ? 'Recount' : 'Record count'}
                    </Button>
                  );
                },
              }),
            ]
          : []),
      ]),
    [canWrite, productsById],
  );
  const table = useTable({
    features: countItemTableFeatures,
    columns,
    data: session.items,
  });

  const referenceError =
    productsQuery.isError || warehousesQuery.isError
      ? formatApiError(
          productsQuery.error ?? warehousesQuery.error,
          'Failed to load product and warehouse details.',
        )
      : null;
  const approveError = formatApiError(
    approveMutation.error,
    'Failed to approve inventory count.',
  );

  return (
    <>
      <section>
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2>{session.name}</h2>
            <p>
              Record physical quantities and review variances before approving
              adjustments.
            </p>
          </div>
          <Badge tone="info">
            {summary.recordedItems} of {summary.totalItems} counted
          </Badge>
        </header>
        <dl className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <CountSessionSummary
            session={session}
            warehousesById={warehousesById}
          />
          <dt>Progress</dt>
          <dd>
            {summary.recordedItems} of {summary.totalItems} items counted
          </dd>
        </dl>

        {feedback && <p role="status">{feedback}</p>}
        {referenceError && <p role="alert">{referenceError}</p>}
        {approveError && <p role="alert">{approveError}</p>}

        <div className="flex flex-wrap items-start gap-3">
          {canApprove && (
            <div className="flex-1">
              {showApproveConfirm ? (
                <section className="border-amber-200 bg-amber-50/70">
                  <h3>Approve inventory count</h3>
                  <p>
                    This will post stock adjustments for{' '}
                    {summary.varianceCount} item
                    {summary.varianceCount === 1 ? '' : 's'} with a variance
                    and close the count. This action cannot be undone.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      disabled={approveMutation.isPending}
                      onClick={() => {
                        setFeedback(null);
                        approveMutation.mutate(
                          { sessionId: session.id },
                          { onSuccess: onApproved },
                        );
                      }}
                    >
                      {approveMutation.isPending
                        ? 'Approving...'
                        : 'Confirm approval'}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={approveMutation.isPending}
                      onClick={() => setShowApproveConfirm(false)}
                    >
                      Back
                    </Button>
                  </div>
                </section>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => {
                    setShowApproveConfirm(true);
                    setShowCancel(false);
                  }}
                >
                  Approve count adjustments
                </Button>
              )}
            </div>
          )}

          {canWrite && (
            <div>
              {showCancel ? (
                <CancelCountForm
                  sessionId={session.id}
                  onCancelled={onCancelled}
                  onKeepCounting={() => setShowCancel(false)}
                />
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setShowCancel(true);
                    setShowApproveConfirm(false);
                  }}
                >
                  Cancel count
                </Button>
              )}
            </div>
          )}
        </div>
      </section>

      <section>
        <header className="space-y-1">
          <h2>Count items</h2>
          <p>Snapshot quantities and latest accepted counts for each item.</p>
        </header>
        {session.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500">
            This count has no items because the warehouse had no active stock
            balances when the count started.
          </p>
        ) : (
          <>
            <DataTable table={table} />

            {selectedItem && canWrite && (
              <RecordQuantityForm
                key={selectedItem.id}
                sessionId={session.id}
                item={selectedItem}
                productLabel={productLabel(
                  productsById,
                  selectedItem.productId,
                )}
                onRecorded={(attempt) => {
                  const label = productLabel(
                    productsById,
                    selectedItem.productId,
                  );
                  onAttemptRecorded(attempt);
                  setSelectedItemId(null);
                  setFeedback(`Physical count recorded for ${label}.`);
                }}
                onCancel={() => setSelectedItemId(null)}
              />
            )}
          </>
        )}
      </section>

      <section>
        <header className="space-y-1">
          <h2>Count differences</h2>
          <p>Accepted physical counts compared with the original snapshot.</p>
        </header>
        {differencesQuery.isPending && (
          <p className="text-slate-500">Loading count differences...</p>
        )}
        {differencesQuery.isError && (
          <p role="alert">
            {formatApiError(
              differencesQuery.error,
              'Failed to load count differences.',
            )}
          </p>
        )}
        {differencesQuery.isSuccess && differences.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-slate-500">
            No quantities have been recorded yet.
          </p>
        )}
        {differencesQuery.isSuccess && differences.length > 0 && (
          <>
            <p className="text-sm text-slate-600">
              {differences.length} counted item
              {differences.length === 1 ? '' : 's'}, {differenceVarianceCount}{' '}
              with a variance.
            </p>
            <div>
              <div className="data-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Snapshot</th>
                      <th scope="col">Counted</th>
                      <th scope="col">Difference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {differences.map((difference) => {
                      const numeric = Number(difference.difference);
                      return (
                        <tr key={difference.itemId}>
                          <td>
                            {productLabel(productsById, difference.productId)}
                          </td>
                          <td className="tabular-nums">
                            {difference.snapshotQuantity}
                          </td>
                          <td className="tabular-nums">
                            {difference.countedQuantity}
                          </td>
                          <td>
                            <Badge
                              tone={
                                numeric === 0
                                  ? 'neutral'
                                  : numeric > 0
                                    ? 'success'
                                    : 'warning'
                              }
                            >
                              {formatSignedDecimal(difference.difference)}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}
