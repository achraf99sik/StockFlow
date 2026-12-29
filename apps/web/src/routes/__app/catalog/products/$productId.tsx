import { createFileRoute } from '@tanstack/react-router';
import { CatalogProductDetail } from '@catalog/index.js';

export const Route = createFileRoute('/__app/catalog/products/$productId')({
  component: CatalogProductDetailPage,
});

function CatalogProductDetailPage() {
  const { productId } = Route.useParams();
  return <CatalogProductDetail productId={productId} />;
}
