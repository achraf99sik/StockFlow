import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { MonitorSmartphone, ShieldCheck } from 'lucide-react';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { DataTable } from '@shared/ui/DataTable.js';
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
          cell: ({ row }) => row.original.organizationName,
        }),
        sessionColumnHelper.display({
          id: 'device',
          header: 'Device',
          cell: ({ row }) => row.original.deviceName ?? '—',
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
            <Button
              type="button"
              variant="danger"
              size="sm"
              aria-label={`Revoke session for ${
                row.original.organizationName
              }${
                row.original.deviceName
                  ? ` on ${row.original.deviceName}`
                  : ''
              }`}
              disabled={revokeMutation.isPending}
              onClick={() => {
                setFeedback(null);
                revokeMutation.mutate(row.original.id, {
                  onSuccess: () => setFeedback('Session revoked.'),
                });
              }}
            >
              Revoke
            </Button>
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
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-700 text-white shadow-[0_14px_28px_-16px_rgb(0_0_0/0.35)]">
            <MonitorSmartphone aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="space-y-1">
            <h2>Active sessions</h2>
            <p className="text-sm leading-6">
              Review signed-in devices and revoke sessions you no longer use.
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">
          <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-brand-500" />
          {sessions.length} active
        </span>
      </header>
      {feedback && <p role="status">{feedback}</p>}
      {revokeError && <p role="alert">{revokeError}</p>}
      {sessionsQuery.isPending && (
        <p className="text-ink-500">Loading active sessions...</p>
      )}
      {sessionsQuery.isError && (
        <p role="alert">
          {formatApiError(
            sessionsQuery.error,
            'Failed to load active sessions.',
          )}
        </p>
      )}
      {sessionsQuery.isSuccess && sessions.length === 0 && (
        <p className="rounded-xl border border-dashed border-ink-300 bg-ink-50 px-4 py-6 text-center text-ink-500">
          No active sessions.
        </p>
      )}
      {sessionsQuery.isSuccess && sessions.length > 0 && (
        <DataTable table={table} />
      )}
    </section>
  );
}
