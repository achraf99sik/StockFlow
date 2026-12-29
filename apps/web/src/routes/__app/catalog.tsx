import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';

export const Route = createFileRoute('/__app/catalog')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'catalog.read');
  },
  component: CatalogLayout,
});

function CatalogLayout() {
  return (
    <main>
      <h1>Catalog</h1>
      <nav aria-label="Catalog sections">
        <ul>
          <li>
            <Link
              to="/catalog"
              activeOptions={{ exact: true }}
              activeProps={{ 'aria-current': 'page' }}
            >
              Products
            </Link>
          </li>
          <li>
            <Link
              to="/catalog/categories"
              activeProps={{ 'aria-current': 'page' }}
            >
              Categories
            </Link>
          </li>
          <li>
            <Link
              to="/catalog/warehouses"
              activeProps={{ 'aria-current': 'page' }}
            >
              Warehouses
            </Link>
          </li>
        </ul>
      </nav>
      <Outlet />
    </main>
  );
}
