import { createFileRoute } from '@tanstack/react-router';
import { CatalogWarehouseDetail } from '@catalog/index.js';

export const Route = createFileRoute('/__app/catalog/warehouses/$warehouseId')({
  component: CatalogWarehouseDetailPage,
});

function CatalogWarehouseDetailPage() {
  const { warehouseId } = Route.useParams();
  return <CatalogWarehouseDetail warehouseId={warehouseId} />;
}
