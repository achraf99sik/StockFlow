import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';

export const Route = createFileRoute('/__app/counts')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'counting.read');
  },
  component: CountsPage,
});

function CountsPage() {
  return (
    <main>
      <h1>Counts</h1>
      <p>Run inventory counts, review differences, and approve adjustments.</p>
    </main>
  );
}
