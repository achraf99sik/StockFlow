import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';
import {
  CountingManager,
  countsSearchSchema,
  type CountsSearch,
} from '@counting/index.js';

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
      <h1>Counts</h1>
      <p>Run inventory counts, review differences, and approve adjustments.</p>
      <CountingManager
        search={search}
        onSearchChange={handleSearchChange}
      />
    </main>
  );
}
