import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { formatApiError } from '@shared/api/errors.js';
import {
  activeSessionsQueryOptions,
  useRevokeSessionMutation,
  type ActiveSession,
} from '../api/auth.queries.js';
import { formatAuthDateTime } from '../model/auth.forms.js';

const sessionsTableFeatures = tableFeatures({});
const sessionColumnHelper = createColumnHelper<
  typeof sessionsTableFeatures,
  ActiveSession
>();
const EMPTY_SESSIONS: ActiveSession[] = [];

export function AccountSessions() {
  const sessionsQuery = useQuery(activeSessionsQueryOptions());
  const revokeMutation = useRevokeSessionMutation();
  const [feedback, setFeedback] = useState<string | null>(null);
  const sessions = sessionsQuery.data ?? EMPTY_SESSIONS;

  const columns = useMemo(
    () =>
      sessionColumnHelper.columns([
        sessionColumnHelper.display({
          id: 'organization',
          header: 'Organization',
          cell: ({ row }) => <code>{row.original.organizationId}</code>,
        }),
        sessionColumnHelper.display({
          id: 'device',
          header: 'Device',
          cell: ({ row }) =>
            row.original.deviceId ? (
              <code>{row.original.deviceId}</code>
            ) : (
              '—'
            ),
        }),
        sessionColumnHelper.display({
          id: 'createdAt',
          header: 'Created',
          cell: ({ row }) => (
            <time dateTime={row.original.createdAt}>
              {formatAuthDateTime(row.original.createdAt)}
            </time>
          ),
        }),
        sessionColumnHelper.display({
          id: 'lastUsedAt',
          header: 'Last used',
          cell: ({ row }) =>
            row.original.lastUsedAt ? (
              <time dateTime={row.original.lastUsedAt}>
                {formatAuthDateTime(row.original.lastUsedAt)}
              </time>
            ) : (
              'Never'
            ),
        }),
        sessionColumnHelper.display({
          id: 'expiresAt',
          header: 'Expires',
          cell: ({ row }) => (
            <time dateTime={row.original.expiresAt}>
              {formatAuthDateTime(row.original.expiresAt)}
            </time>
          ),
        }),
        sessionColumnHelper.display({
          id: 'actions',
          header: 'Actions',
          cell: ({ row }) => (
            <button
              type="button"
              aria-label={`Revoke session ${row.original.id}`}
              disabled={revokeMutation.isPending}
              onClick={() => {
                setFeedback(null);
                revokeMutation.mutate(row.original.id, {
                  onSuccess: () => setFeedback('Session revoked.'),
                });
              }}
            >
              Revoke
            </button>
          ),
        }),
      ]),
    [revokeMutation],
  );

  const table = useTable({
    features: sessionsTableFeatures,
    columns,
    data: sessions,
  });

  const revokeError = formatApiError(
    revokeMutation.error,
    'Failed to revoke session.',
  );

  return (
    <section>
      <h2>Active sessions</h2>
      <p>Review signed-in devices and revoke sessions you no longer use.</p>
      {feedback && <p role="status">{feedback}</p>}
      {revokeError && <p role="alert">{revokeError}</p>}
      {sessionsQuery.isPending && <p>Loading active sessions...</p>}
      {sessionsQuery.isError && (
        <p role="alert">
          {formatApiError(
            sessionsQuery.error,
            'Failed to load active sessions.',
          )}
        </p>
      )}
      {sessionsQuery.isSuccess && sessions.length === 0 && (
        <p>No active sessions.</p>
      )}
      {sessionsQuery.isSuccess && sessions.length > 0 && (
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
