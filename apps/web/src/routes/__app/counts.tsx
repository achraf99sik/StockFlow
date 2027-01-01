import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { requirePermission } from '@auth/model/guards.js';
import { CountingManager } from '@counting/components/CountingManager.js';
import { countsSearchSchema, type CountsSearch } from '@counting/model/counting-search.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

export const Route = createFileRoute('/__app/counts')({
  validateSearch: countsSearchSchema,
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'counting.read');
  },
  component: CountsPage,
});

function CountsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const handleSearchChange = (next: CountsSearch) => {
    void navigate({ to: '/counts', search: next, replace: true });
  };

  return (
    <main>
      <PageHeader
        title="Counts"
        description="Run inventory counts, review differences, and approve adjustments."
      />
      <CountingManager
        search={search}
        onSearchChange={handleSearchChange}
      />
    </main>
  );
}
