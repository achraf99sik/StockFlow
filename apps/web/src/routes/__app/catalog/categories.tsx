import { createFileRoute } from '@tanstack/react-router';
import { CatalogCategories } from '@catalog/components/CatalogCategories.js';

export const Route = createFileRoute('/__app/catalog/categories')({
  component: CatalogCategoriesPage,
});

function CatalogCategoriesPage() {
  return <CatalogCategories />;
}
