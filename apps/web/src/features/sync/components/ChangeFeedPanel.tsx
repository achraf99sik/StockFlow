import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { formatApiError } from '@shared/api/errors.js';
import { Badge } from '@shared/ui/Badge.js';
import { Button } from '@shared/ui/Button.js';
import { DataTable } from '@shared/ui/DataTable.js';
import {
  localChangesQueryOptions,
  syncMetaQueryOptions,
  usePullSyncChangesMutation,
} from '../api/sync.queries.js';
import {
  describeSyncChange,
  formatChangePayload,
  formatSyncDateTime,
  syncChangeTypeLabel,
  syncEntityTypeLabel,
  type LocalSyncChange,
} from '../model/sync.forms.js';

const changeTableFeatures = tableFeatures({});
const changeColumnHelper = createColumnHelper<
  typeof changeTableFeatures,
  LocalSyncChange
>();
const EMPTY_CHANGES: LocalSyncChange[] = [];

export interface ChangeFeedPanelProps {
  organizationId: string;
  online: boolean;
}

export function ChangeFeedPanel({
  organizationId,
  online,
}: ChangeFeedPanelProps) {
  const metaQuery = useQuery(syncMetaQueryOptions(organizationId));
  const changesQuery = useQuery(localChangesQueryOptions(organizationId));
  const pullMutation = usePullSyncChangesMutation(organizationId);
  const [feedback, setFeedback] = useState<string | null>(null);

  const meta = metaQuery.data;
  const changes = changesQuery.data ?? EMPTY_CHANGES;

  const columns = useMemo(
    () =>
      changeColumnHelper.columns([
        changeColumnHelper.display({
          id: 'sequence',
          header: 'Sequence',
          cell: ({ row }) => row.original.sequence,
        }),
        changeColumnHelper.display({
          id: 'changeType',
          header: 'Change',
          cell: ({ row }) => {
            const label = syncChangeTypeLabel(row.original.changeType);
            return (
              <Badge
                tone={
                  label === 'Delete'
                    ? 'danger'
                    : label === 'Upsert'
                      ? 'success'
                      : 'info'
                }
              >
                {label}
              </Badge>
            );
          },
        }),
        changeColumnHelper.display({
          id: 'entityType',
          header: 'Entity',
          cell: ({ row }) => syncEntityTypeLabel(row.original.entityType),
        }),
        changeColumnHelper.display({
          id: 'createdAt',
          header: 'Created',
          cell: ({ row }) => (
            <time dateTime={row.original.createdAt}>
              {formatSyncDateTime(row.original.createdAt)}
            </time>
          ),
        }),
        changeColumnHelper.display({
          id: 'payload',
          header: 'Details',
          cell: ({ row }) => (
            <details>
              <summary>{describeSyncChange(row.original)}</summary>
              <pre>{formatChangePayload(row.original.payload)}</pre>
            </details>
          ),
        }),
      ]),
    [],
  );
  const table = useTable({
    features: changeTableFeatures,
    columns,
    data: changes,
  });

  const pullError = formatApiError(
    pullMutation.error,
    'Failed to pull server changes.',
  );

  return (
    <section>
      <header className="space-y-1">
        <h2>Change feed</h2>
        <p>
          Pull incremental server changes after the last acknowledged sequence
          so this device stays up to date.
        </p>
      </header>
      <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium text-slate-500">
            Last pulled sequence
          </dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">
            {meta?.lastPulledSequence ?? '0'}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">
            Recent changes stored
          </dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums">
            {changes.length}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="primary"
          disabled={!online || pullMutation.isPending || !meta}
          onClick={() => {
            setFeedback(null);
            pullMutation.mutate(meta?.lastPulledSequence ?? null, {
              onSuccess: (response) => {
                const count = response.changes.length;
                setFeedback(
                  `Pulled ${count} ${count === 1 ? 'change' : 'changes'}. Cursor is now ${response.nextSequence}.`,
                );
              },
            });
          }}
        >
          {pullMutation.isPending ? 'Pulling changes...' : 'Pull changes'}
        </Button>
        {!online && (
          <p className="text-sm text-amber-700">
            Connect to the network to pull server changes.
          </p>
        )}
      </div>
      {feedback && <p role="status">{feedback}</p>}
      {pullError && <p role="alert">{pullError}</p>}

      {changesQuery.isPending && (
        <p className="text-slate-500">Loading stored changes...</p>
      )}
      {changesQuery.isError && (
        <p role="alert">
          {formatApiError(changesQuery.error, 'Failed to load stored changes.')}
        </p>
      )}
      {changesQuery.isSuccess && changes.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500">
          No server changes have been pulled yet.
        </p>
      )}
      {changesQuery.isSuccess && changes.length > 0 && (
        <DataTable table={table} />
      )}
    </section>
  );
}
