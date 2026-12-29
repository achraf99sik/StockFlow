import { createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  CatalogProducts,
  catalogProductSearchSchema,
  type CatalogProductSearch,
} from '@catalog/index.js';

export const Route = createFileRoute('/__app/catalog/')({
  validateSearch: catalogProductSearchSchema,
  component: CatalogIndexPage,
});

function CatalogIndexPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const handleSearchChange = (next: CatalogProductSearch) => {
    void navigate({ to: '/catalog', search: next, replace: true });
  };

  return (
    <CatalogProducts search={search} onSearchChange={handleSearchChange} />
  );
}
