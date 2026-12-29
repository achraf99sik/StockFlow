import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';
import {
  ReportingManager,
  reportingSearchSchema,
  type ReportingSearch,
} from '@reporting/index.js';

export const Route = createFileRoute('/__app/reports')({
  validateSearch: reportingSearchSchema,
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'reports.read');
  },
  component: ReportsPage,
});

function ReportsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const handleSearchChange = (next: ReportingSearch) => {
    void navigate({ to: '/reports', search: next, replace: true });
  };

  return (
    <main>
      <h1>Reports</h1>
      <p>View dashboards, inventory reports, and audit history.</p>
      <ReportingManager
        search={search}
        onSearchChange={handleSearchChange}
      />
    </main>
  );
}
