import { useSelector } from 'react-redux';
import { selectActiveOrgId, useHasPermission } from '@auth/index.js';
import { useOnlineStatus } from '../model/useOnlineStatus.js';
import { CachedDataPanel } from './CachedDataPanel.js';
import { ChangeFeedPanel } from './ChangeFeedPanel.js';
import { OfflineMovementForm } from './OfflineMovementForm.js';
import { OfflineOperationsQueue } from './OfflineOperationsQueue.js';
import { SyncStatusPanel } from './SyncStatusPanel.js';

export function SyncManager() {
  const organizationId = useSelector(selectActiveOrgId);
  const canWrite = useHasPermission('sync.write');
  const online = useOnlineStatus();

  if (!organizationId) {
    return (
      <p role="alert">
        Select an organization to manage offline synchronization.
      </p>
    );
  }

  return (
    <>
      <SyncStatusPanel
        organizationId={organizationId}
        online={online}
        canWrite={canWrite}
      />

      {canWrite ? (
        <OfflineMovementForm organizationId={organizationId} />
      ) : (
        <section>
          <h2>Record stock movement offline</h2>
          <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-slate-600">
            You do not have permission to queue offline stock movements or
            synchronize operations.
          </p>
        </section>
      )}

      <OfflineOperationsQueue
        organizationId={organizationId}
        canWrite={canWrite}
        online={online}
      />

      <CachedDataPanel organizationId={organizationId} online={online} />
      <ChangeFeedPanel organizationId={organizationId} online={online} />
    </>
  );
}
