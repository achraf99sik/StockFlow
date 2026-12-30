import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import type {
  CatalogProduct,
  CatalogWarehouse,
} from '@catalog/api/catalog.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import { useIndexById } from '@shared/lib/useIndexById.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import { DataTable } from '@shared/ui/DataTable.js';
import {
  localCachedDataQueryOptions,
  localOperationsQueryOptions,
  useResolveSyncConflictMutation,
} from '../api/sync.queries.js';
import {
  describeOfflineMovementPayload,
  formatSyncDateTime,
  syncEntityTypeLabel,
  syncOperationTypeLabel,
  syncStatusLabel,
  type LocalSyncOperation,
} from '../model/sync.forms.js';

const queueTableFeatures = tableFeatures({});
const queueColumnHelper = createColumnHelper<
  typeof queueTableFeatures,
  LocalSyncOperation
>();
const EMPTY_OPERATIONS: LocalSyncOperation[] = [];
const EMPTY_PRODUCTS: CatalogProduct[] = [];
const EMPTY_WAREHOUSES: CatalogWarehouse[] = [];

export interface OfflineOperationsQueueProps {
  organizationId: string;
  canWrite: boolean;
  online: boolean;
}

export function OfflineOperationsQueue({
  organizationId,
  canWrite,
  online,
}: OfflineOperationsQueueProps) {
  const operationsQuery = useQuery(localOperationsQueryOptions(organizationId));
  const cachedDataQuery = useQuery(localCachedDataQueryOptions(organizationId));
  const {
    mutate: resolveMutation,
    isPending: isResolving,
    error: resolveErrorRaw,
  } = useResolveSyncConflictMutation(organizationId);
  const [feedback, setFeedback] = useState<string | null>(null);

  const operations = operationsQuery.data ?? EMPTY_OPERATIONS;
  const products = cachedDataQuery.data?.products ?? EMPTY_PRODUCTS;
  const warehouses = cachedDataQuery.data?.warehouses ?? EMPTY_WAREHOUSES;

  const productsById = useIndexById(products);
  const warehousesById = useIndexById(warehouses);

  const resolveConflict = useCallback(
    (operationId: string, resolution: 'REJECTED' | 'RETRY') => {
      setFeedback(null);
      resolveMutation(
        { operationId, resolution },
        {
          onSuccess: () => {
            setFeedback(
              resolution === 'RETRY'
                ? 'Conflict resolved: operation will be retried.'
                : 'Conflict resolved: operation rejected.',
            );
          },
        },
      );
    },
    [resolveMutation],
  );

  const columns = useMemo(
    () =>
      queueColumnHelper.columns([
        queueColumnHelper.display({
          id: 'createdAt',
          header: 'Created',
          cell: ({ row }) => (
            <time dateTime={row.original.createdAt}>
              {formatSyncDateTime(row.original.createdAt)}
            </time>
          ),
        }),
        queueColumnHelper.display({
          id: 'operation',
          header: 'Operation',
          cell: ({ row }) =>
            describeOfflineMovementPayload(
              row.original.payload,
              productsById,
              warehousesById,
            ),
        }),
        queueColumnHelper.display({
          id: 'type',
          header: 'Type',
          cell: ({ row }) =>
            `${syncOperationTypeLabel(
              row.original.operationType,
            )} ${syncEntityTypeLabel(row.original.entityType)}`,
        }),
        queueColumnHelper.display({
          id: 'status',
          header: 'Status',
          cell: ({ row }) => {
            const status = syncStatusLabel(row.original.status);
            return (
              <Badge
                tone={
                  status === 'Synced'
                    ? 'success'
                    : status === 'Conflict'
                      ? 'danger'
                      : status === 'Retry scheduled'
                        ? 'warning'
                        : 'info'
                }
              >
                {status}
              </Badge>
            );
          },
        }),
        queueColumnHelper.display({
          id: 'attempts',
          header: 'Attempts',
          cell: ({ row }) => row.original.attempts,
        }),
        queueColumnHelper.display({
          id: 'details',
          header: 'Details',
          cell: ({ row }) => {
            const operation = row.original;
            const details: string[] = [];
            if (operation.errorMessage) {
              details.push(operation.errorMessage);
            }
            if (operation.status === 'RETRY' && operation.nextRetryAt) {
              details.push(
                `Next retry: ${formatSyncDateTime(operation.nextRetryAt)}`,
              );
            }
            if (operation.processedAt) {
              details.push(
                `Processed: ${formatSyncDateTime(operation.processedAt)}`,
              );
            }
            return details.length > 0 ? details.join(' — ') : '—';
          },
        }),
        ...(canWrite
          ? [
              queueColumnHelper.display({
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => {
                  const operation = row.original;
                  if (operation.status !== 'CONFLICT') return '—';
                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        aria-label={`Retry conflicted operation ${operation.operationId}`}
                        disabled={!online || isResolving}
                        onClick={() =>
                          resolveConflict(operation.operationId, 'RETRY')
                        }
                      >
                        Retry conflict
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        aria-label={`Reject conflicted operation ${operation.operationId}`}
                        disabled={!online || isResolving}
                        onClick={() =>
                          resolveConflict(operation.operationId, 'REJECTED')
                        }
                      >
                        Reject conflict
                      </Button>
                    </div>
                  );
                },
              }),
            ]
          : []),
      ]),
    [
      canWrite,
      isResolving,
      online,
      productsById,
      resolveConflict,
      warehousesById,
    ],
  );
  const table = useTable({
    features: queueTableFeatures,
    columns,
    data: operations,
  });

  const resolveError = formatApiError(
    resolveErrorRaw,
    'Failed to resolve synchronization conflict.',
  );

  return (
    <section>
      <header className="space-y-1">
        <h3>Offline operation queue</h3>
        <p>
          Operations are stored in IndexedDB in the order they were created and
          submitted to the server when synchronized.
        </p>
      </header>
      {!canWrite && (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-600">
          You can inspect queued operations and conflicts, but resolving
          conflicts requires synchronization write permission.
        </p>
      )}
      {canWrite &&
        !online &&
        operations.some((op) => op.status === 'CONFLICT') && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">
            Connect to the network before resolving conflicts.
          </p>
        )}
      {feedback && <p role="status">{feedback}</p>}
      {resolveError && <p role="alert">{resolveError}</p>}

      {operationsQuery.isPending && (
        <p className="text-slate-500">Loading offline operations...</p>
      )}
      {operationsQuery.isError && (
        <p role="alert">
          {formatApiError(
            operationsQuery.error,
            'Failed to load offline operations.',
          )}
        </p>
      )}
      {operationsQuery.isSuccess && operations.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500">
          No offline operations recorded yet.
        </p>
      )}
      {operationsQuery.isSuccess && operations.length > 0 && (
        <DataTable table={table} />
      )}
    </section>
  );
}
