import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/model/guards.js';
import { SyncManager } from '@sync/components/SyncManager.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

export const Route = createFileRoute('/__app/sync')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'sync.read');
  },
  component: SyncPage,
});

function SyncPage() {
  return (
    <main>
      <PageHeader
        title="Sync"
        description="Queue offline stock movements, inspect synchronization status and conflicts, manage cached reference data, and pull server changes."
      />
      <SyncManager />
    </main>
  );
}
