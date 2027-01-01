import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { StockBalances } from '@inventory/components/StockBalances.js';
import { stockBalancesSearchSchema, type StockBalancesSearch } from '@inventory/model/stock-search.js';

export const Route = createFileRoute('/__app/stock/')({
  validateSearch: stockBalancesSearchSchema,
  component: StockBalancesPage,
});

function StockBalancesPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const handleSearchChange = (next: StockBalancesSearch) => {
    void navigate({ to: '/stock', search: next, replace: true });
  };

  return (
    <StockBalances search={search} onSearchChange={handleSearchChange} />
  );
}
