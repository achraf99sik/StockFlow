import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';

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
      <p>Inspect synchronization status, conflicts, and cached data.</p>
    </main>
  );
}
