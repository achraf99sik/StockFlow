import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
import { requirePermission } from '@auth/model/guards.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

export const Route = createFileRoute('/__app/catalog')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'catalog.read');
  },
  component: CatalogLayout,
});

const tabClass =
  'subnav-tab inline-flex min-h-11 shrink-0 snap-start items-center whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-100 hover:text-ink-900 data-[status=active]:bg-brand-700 data-[status=active]:text-white data-[status=active]:shadow-sm sm:min-h-0';

function CatalogLayout() {
  return (
    <main>
      <PageHeader
        title="Catalog"
        description="Maintain products, categories, and warehouses used by stock operations."
      />
      <nav
        aria-label="Catalog sections"
        className="subnav-tabs -mx-1 flex snap-x gap-1.5 overflow-x-auto rounded-2xl border border-ink-200/80 bg-white p-1.5 shadow-[0_1px_2px_rgb(44_44_44/0.04)]"
      >
        <Link
          to="/catalog"
          activeOptions={{ exact: true }}
          activeProps={{ 'aria-current': 'page' }}
          className={tabClass}
        >
          Products
        </Link>
        <Link
          to="/catalog/categories"
          activeProps={{ 'aria-current': 'page' }}
          className={tabClass}
        >
          Categories
        </Link>
        <Link
          to="/catalog/warehouses"
          activeProps={{ 'aria-current': 'page' }}
          className={tabClass}
        >
          Warehouses
        </Link>
      </nav>
      <Outlet />
    </main>
  );
}
