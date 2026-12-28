import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';

export const Route = createFileRoute('/__app/catalog')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'catalog.read');
  },
  component: CatalogPage,
});

function CatalogPage() {
  return (
    <main>
      <h1>Catalog</h1>
      <p>Manage products, categories, barcodes, and warehouses.</p>
    </main>
  );
}
