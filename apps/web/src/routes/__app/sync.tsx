import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';
import { SyncManager } from '@sync/index.js';

export const Route = createFileRoute('/__app/sync')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'sync.read');
  },
  component: SyncPage,
});

function SyncPage() {
  return (
    <main>
      <h1>Sync</h1>
      <p>
        Queue offline stock movements, inspect synchronization status and
        conflicts, manage cached reference data, and pull server changes.
      </p>
      <SyncManager />
    </main>
  );
}
