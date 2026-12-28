import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';

export const Route = createFileRoute('/__app/reports')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'reports.read');
  },
  component: ReportsPage,
});

function ReportsPage() {
  return (
    <main>
      <h1>Reports</h1>
      <p>View dashboards, inventory reports, and audit history.</p>
    </main>
  );
}
