import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
import {
  Building2,
  Boxes,
  UserRound,
} from 'lucide-react';
import { requireActiveOrganization, SignOutButton } from '@auth/index.js';
import { OrganizationSwitcher } from '@organizations/index.js';
import { WorkspaceNavigation } from '../app/WorkspaceNavigation.js';

export const Route = createFileRoute('/__app')({
  beforeLoad: ({ context, location }) => {
    requireActiveOrganization(context.store.getState().session, location.href);
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal-600 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>
      <aside className="flex flex-col border-b border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-600 text-white shadow-sm">
            <Boxes aria-hidden="true" className="h-5 w-5" />
          </span>
          <Link
            to="/"
            className="text-lg font-semibold tracking-tight text-slate-950 no-underline"
          >
            StockFlow
          </Link>
        </div>
        <div className="border-y border-slate-200 px-3 py-3 lg:border-b-0">
          <OrganizationSwitcher />
        </div>
        <div className="flex flex-1 flex-col px-3 py-4">
          <WorkspaceNavigation />
        </div>
        <div className="border-t border-slate-200 p-3">
          <nav
            aria-label="Account"
            className="flex flex-wrap gap-1 lg:flex-col"
          >
            <Link
              to="/account"
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 no-underline data-[status=active]:bg-teal-50 data-[status=active]:text-teal-800"
            >
              <UserRound aria-hidden="true" className="h-4 w-4 shrink-0" />
              Account settings
            </Link>
            <Link
              to="/onboarding"
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 no-underline data-[status=active]:bg-teal-50 data-[status=active]:text-teal-800"
            >
              <Building2 aria-hidden="true" className="h-4 w-4 shrink-0" />
              Manage organizations
            </Link>
            <SignOutButton />
          </nav>
        </div>
      </aside>
      <div className="min-w-0 flex-1 lg:pl-64">
        <div id="main-content" tabIndex={-1}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
