import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
import { requirePermission } from '@auth/model/guards.js';
import { useHasPermission } from '@auth/model/usePermission.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

export const Route = createFileRoute('/__app/stock')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'inventory.read');
  },
  component: StockLayout,
});

const tabClass =
  'subnav-tab inline-flex min-h-11 shrink-0 snap-start items-center whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-100 hover:text-ink-900 data-[status=active]:bg-brand-700 data-[status=active]:text-white data-[status=active]:shadow-sm sm:min-h-0';

function StockLayout() {
  const hasWrite = useHasPermission('inventory.write');

  return (
    <main>
      <PageHeader
        title="Stock"
        description="Monitor balances, review movement history, and record stock movements."
      />
      <nav
        aria-label="Stock sections"
        className="subnav-tabs -mx-1 flex snap-x gap-1.5 overflow-x-auto rounded-2xl border border-ink-200/80 bg-white p-1.5 shadow-[0_1px_2px_rgb(44_44_44/0.04)]"
      >
        <Link
          to="/stock"
          activeOptions={{ exact: true }}
          activeProps={{ 'aria-current': 'page' }}
          className={tabClass}
        >
          Balances
        </Link>
        <Link
          to="/stock/movements"
          activeProps={{ 'aria-current': 'page' }}
          className={tabClass}
        >
          Movement history
        </Link>
        {hasWrite && (
          <>
            <Link
              to="/stock/receipts"
              activeProps={{ 'aria-current': 'page' }}
              className={tabClass}
            >
              Record receipt
            </Link>
            <Link
              to="/stock/issues"
              activeProps={{ 'aria-current': 'page' }}
              className={tabClass}
            >
              Record issue
            </Link>
            <Link
              to="/stock/transfers"
              activeProps={{ 'aria-current': 'page' }}
              className={tabClass}
            >
              Transfer stock
            </Link>
            <Link
              to="/stock/adjustments"
              activeProps={{ 'aria-current': 'page' }}
              className={tabClass}
            >
              Adjust stock
            </Link>
          </>
        )}
      </nav>
      <Outlet />
    </main>
  );
}
