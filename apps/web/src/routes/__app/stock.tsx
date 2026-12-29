import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
import { requirePermission, useHasPermission } from '@auth/index.js';

export const Route = createFileRoute('/__app/stock')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'inventory.read');
  },
  component: StockLayout,
});

function StockLayout() {
  const hasWrite = useHasPermission('inventory.write');

  return (
    <main>
      <h1>Stock</h1>
      <nav aria-label="Stock sections">
        <ul>
          <li>
            <Link
              to="/stock"
              activeOptions={{ exact: true }}
              activeProps={{ 'aria-current': 'page' }}
            >
              Balances
            </Link>
          </li>
          <li>
            <Link
              to="/stock/movements"
              activeProps={{ 'aria-current': 'page' }}
            >
              Movement history
            </Link>
          </li>
          {hasWrite && (
            <>
              <li>
                <Link
                  to="/stock/receipts"
                  activeProps={{ 'aria-current': 'page' }}
                >
                  Record receipt
                </Link>
              </li>
              <li>
                <Link
                  to="/stock/issues"
                  activeProps={{ 'aria-current': 'page' }}
                >
                  Record issue
                </Link>
              </li>
              <li>
                <Link
                  to="/stock/transfers"
                  activeProps={{ 'aria-current': 'page' }}
                >
                  Transfer stock
                </Link>
              </li>
              <li>
                <Link
                  to="/stock/adjustments"
                  activeProps={{ 'aria-current': 'page' }}
                >
                  Adjust stock
                </Link>
              </li>
            </>
          )}
        </ul>
      </nav>
      <Outlet />
    </main>
  );
}
