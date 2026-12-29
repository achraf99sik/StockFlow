import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { formatApiError } from '@shared/api/errors.js';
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
          cell: ({ row }) => syncChangeTypeLabel(row.original.changeType),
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
      <h2>Change feed</h2>
      <p>
        Pull incremental server changes after the last acknowledged sequence so
        this device stays up to date.
      </p>
      <dl>
        <dt>Last pulled sequence</dt>
        <dd>{meta?.lastPulledSequence ?? '0'}</dd>
        <dt>Recent changes stored</dt>
        <dd>{changes.length}</dd>
      </dl>

      <button
        type="button"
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
      </button>
      {!online && <p>Connect to the network to pull server changes.</p>}
      {feedback && <p role="status">{feedback}</p>}
      {pullError && <p role="alert">{pullError}</p>}

      {changesQuery.isPending && <p>Loading stored changes...</p>}
      {changesQuery.isError && (
        <p role="alert">
          {formatApiError(
            changesQuery.error,
            'Failed to load stored changes.',
          )}
        </p>
      )}
      {changesQuery.isSuccess && changes.length === 0 && (
        <p>No server changes have been pulled yet.</p>
      )}
      {changesQuery.isSuccess && changes.length > 0 && (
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
      )}
    </section>
  );
}
