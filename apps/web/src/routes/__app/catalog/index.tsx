import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { CatalogProducts } from '@catalog/components/CatalogProducts.js';
import { catalogProductSearchSchema, type CatalogProductSearch } from '@catalog/model/product-search.js';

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
