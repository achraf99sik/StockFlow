import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { requirePermission } from '@auth/model/guards.js';
import { ReportingManager } from '@reporting/components/ReportingManager.js';
import { reportingSearchSchema, type ReportingSearch } from '@reporting/model/reporting-search.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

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
      <PageHeader
        title="Reports"
        description="View dashboards, inventory reports, and audit history."
      />
      <ReportingManager
        search={search}
        onSearchChange={handleSearchChange}
      />
    </main>
  );
}
