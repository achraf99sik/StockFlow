import { createFileRoute } from '@tanstack/react-router';
import { CatalogWarehouses } from '@catalog/index.js';

export const Route = createFileRoute('/__app/catalog/warehouses')({
  component: CatalogWarehousesPage,
});

function CatalogWarehousesPage() {
  return <CatalogWarehouses />;
}
