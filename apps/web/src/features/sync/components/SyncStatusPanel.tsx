import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatApiError } from '@shared/api/errors.js';
import {
  localOperationsQueryOptions,
  serverSyncStatusQueryOptions,
  syncMetaQueryOptions,
  useRetryFailedSyncOperationsMutation,
  useSynchronizeOfflineOperationsMutation,
  type SynchronizeOfflineOperationsResult,
} from '../api/sync.queries.js';
import {
  countLocalOperationsByStatus,
  formatSyncDateTime,
  isFailedOperation,
  isPushableOperation,
  type LocalSyncOperation,
} from '../model/sync.forms.js';

const EMPTY_OPERATIONS: LocalSyncOperation[] = [];

function formatSynchronizationFeedback(
  result: SynchronizeOfflineOperationsResult,
  retriedCount = 0,
): string {
  if (!result.processed) {
    return 'No offline operations are ready to synchronize yet.';
  }

  const prefix =
    retriedCount > 0
      ? `Retried ${retriedCount} failed ${
          retriedCount === 1 ? 'operation' : 'operations'
        }. `
      : '';

  if (result.results.length === 0) {
    return `${prefix}Synchronization complete. No pending operations were processed.`;
  }

  const accepted = result.results.filter(
    (entry) => entry.status === 'ACCEPTED',
  ).length;
  const conflicted = result.results.filter(
    (entry) => entry.status === 'CONFLICT',
  ).length;
  const rejected = result.results.filter(
    (entry) => entry.status === 'REJECTED',
  ).length;
  const retry = result.results.filter(
    (entry) => entry.status === 'RETRY',
  ).length;

  const parts: string[] = [];
  if (accepted > 0) parts.push(`${accepted} accepted`);
  if (conflicted > 0) parts.push(`${conflicted} conflicted`);
  if (rejected > 0) parts.push(`${rejected} rejected`);
  if (retry > 0) parts.push(`${retry} scheduled for retry`);

  return `${prefix}Synchronization complete: ${parts.join(', ')}.`;
}

export interface SyncStatusPanelProps {
  organizationId: string;
  online: boolean;
  canWrite: boolean;
}

export function SyncStatusPanel({
  organizationId,
  online,
  canWrite,
}: SyncStatusPanelProps) {
  const metaQuery = useQuery(syncMetaQueryOptions(organizationId));
  const operationsQuery = useQuery(
    localOperationsQueryOptions(organizationId),
  );
  const meta = metaQuery.data;
  const operations = operationsQuery.data ?? EMPTY_OPERATIONS;
  const statusQuery = useQuery(
    serverSyncStatusQueryOptions(
      organizationId,
      meta?.deviceId ?? '',
      Boolean(meta?.deviceRegistered),
    ),
  );
  const {
    mutate: synchronize,
    isPending: isSynchronizing,
    error: synchronizeError,
  } = useSynchronizeOfflineOperationsMutation(organizationId);
  const {
    mutate: retryFailed,
    isPending: isRetrying,
    error: retryError,
  } = useRetryFailedSyncOperationsMutation(organizationId);
  const [feedback, setFeedback] = useState<string | null>(null);

  const localCounts = useMemo(
    () => countLocalOperationsByStatus(operations),
    [operations],
  );
  const pushableCount = operations.filter(isPushableOperation).length;
  const localFailedCount = operations.filter(isFailedOperation).length;
  const serverStatus = statusQuery.data;
  const failedCount = serverStatus?.failed ?? localFailedCount;
  const lastSyncAt = serverStatus?.lastSyncAt ?? meta?.lastSyncAt ?? null;
  const isBusy = isSynchronizing || isRetrying;

  const initialCheckDoneRef = useRef(false);
  const previousOnlineRef = useRef(online);

  useEffect(() => {
    const wasOnline = previousOnlineRef.current;
    previousOnlineRef.current = online;

    if (!meta || !operationsQuery.isSuccess) return;

    const initialCheck = !initialCheckDoneRef.current && online;
    if (initialCheck) {
      initialCheckDoneRef.current = true;
    }

    if (!online || !canWrite || pushableCount === 0 || isBusy) return;
    if (!initialCheck && !(online && !wasOnline)) return;

    setFeedback(null);
    synchronize(undefined, {
      onSuccess: (result) => {
        setFeedback(formatSynchronizationFeedback(result));
      },
    });
  }, [
    online,
    canWrite,
    meta,
    operationsQuery.isSuccess,
    pushableCount,
    isBusy,
    synchronize,
  ]);

  const syncError = formatApiError(
    synchronizeError,
    'Failed to synchronize offline operations.',
  );
  const retryErrorText = formatApiError(
    retryError,
    'Failed to retry failed operations.',
  );

  const handleSynchronize = () => {
    setFeedback(null);
    synchronize(undefined, {
      onSuccess: (result) => {
        setFeedback(formatSynchronizationFeedback(result));
      },
    });
  };

  const handleRetryFailed = () => {
    setFeedback(null);
    retryFailed(undefined, {
      onSuccess: (response) => {
        if (response.retried === 0) {
          setFeedback('No failed operations were queued for retry.');
          return;
        }
        synchronize(undefined, {
          onSuccess: (result) => {
            setFeedback(
              formatSynchronizationFeedback(result, response.retried),
            );
          },
        });
      },
    });
  };

  return (
    <section>
      <h2>Synchronization status</h2>
      <p role="status">
        {online
          ? 'Online — synchronization is available.'
          : 'Offline — operations are stored locally until connectivity returns.'}
      </p>

      {metaQuery.isPending && <p>Loading local device...</p>}
      {metaQuery.isError && (
        <p role="alert">
          {formatApiError(
            metaQuery.error,
            'Failed to load local device information.',
          )}
        </p>
      )}
      {meta && (
        <dl>
          <dt>Device</dt>
          <dd>{meta.deviceName}</dd>
          <dt>Device ID</dt>
          <dd>
            <code>{meta.deviceId}</code>
          </dd>
          <dt>Registration</dt>
          <dd>
            {meta.deviceRegistered
              ? 'Registered with server'
              : 'Not registered yet'}
          </dd>
          <dt>Last synchronized</dt>
          <dd>
            {lastSyncAt ? (
              <time dateTime={lastSyncAt}>
                {formatSyncDateTime(lastSyncAt)}
              </time>
            ) : (
              'Never'
            )}
          </dd>
        </dl>
      )}

      <h3>Local queue</h3>
      <dl>
        <dt>Waiting to synchronize</dt>
        <dd>{pushableCount}</dd>
        <dt>Synced locally</dt>
        <dd>{localCounts.ACCEPTED}</dd>
        <dt>Conflicts locally</dt>
        <dd>{localCounts.CONFLICT}</dd>
        <dt>Failed locally</dt>
        <dd>{localFailedCount}</dd>
      </dl>

      {meta && !meta.deviceRegistered && (
        <p>This device has not synchronized any operations yet.</p>
      )}
      {meta?.deviceRegistered && statusQuery.isPending && (
        <p>Loading server synchronization status...</p>
      )}
      {meta?.deviceRegistered && statusQuery.isError && (
        <p role="alert">
          {formatApiError(
            statusQuery.error,
            'Failed to load server synchronization status.',
          )}
        </p>
      )}
      {serverStatus && (
        <>
          <h3>Server status</h3>
          <dl>
            <dt>Pending</dt>
            <dd>{serverStatus.pending}</dd>
            <dt>Processing</dt>
            <dd>{serverStatus.counts.PROCESSING ?? 0}</dd>
            <dt>Retry scheduled</dt>
            <dd>{serverStatus.retry}</dd>
            <dt>Conflicts</dt>
            <dd>{serverStatus.conflicted}</dd>
            <dt>Failed or rejected</dt>
            <dd>{serverStatus.failed}</dd>
            <dt>Synced</dt>
            <dd>{serverStatus.accepted}</dd>
          </dl>
        </>
      )}

      {feedback && <p role="status">{feedback}</p>}
      {syncError && <p role="alert">{syncError}</p>}
      {retryErrorText && <p role="alert">{retryErrorText}</p>}

      {canWrite ? (
        <div>
          <button
            type="button"
            disabled={
              !online ||
              isBusy ||
              !meta ||
              (!meta.deviceRegistered && pushableCount === 0)
            }
            onClick={handleSynchronize}
          >
            {isSynchronizing ? 'Synchronizing...' : 'Synchronize now'}
          </button>
          <button
            type="button"
            disabled={
              !online ||
              isBusy ||
              !meta?.deviceRegistered ||
              failedCount === 0
            }
            onClick={handleRetryFailed}
          >
            {isRetrying ? 'Retrying failed...' : 'Retry failed operations'}
          </button>
        </div>
      ) : (
        <p>
          You have read-only synchronization access. Pushing or retrying
          operations requires synchronization write permission.
        </p>
      )}
    </section>
  );
}
