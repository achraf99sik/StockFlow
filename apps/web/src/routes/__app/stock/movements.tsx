import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { StockMovements } from '@inventory/index.js';
import {
  stockMovementsSearchSchema,
  type StockMovementsSearch,
} from '@inventory/index.js';

export const Route = createFileRoute('/__app/stock/movements')({
  validateSearch: stockMovementsSearchSchema,
  component: StockMovementsPage,
});

function StockMovementsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const handleSearchChange = (next: StockMovementsSearch) => {
    void navigate({ to: '/stock/movements', search: next, replace: true });
  };

  return (
    <StockMovements search={search} onSearchChange={handleSearchChange} />
  );
}
