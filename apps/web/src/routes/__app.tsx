import { createFileRoute, Link, Outlet } from '@tanstack/react-router';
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
    <div>
      <header>
        <p>
          <Link to="/">
            <strong>StockFlow</strong>
          </Link>
        </p>
        <OrganizationSwitcher />
        <WorkspaceNavigation />
        <nav aria-label="Account">
          <Link to="/account">Account settings</Link>
          <Link to="/onboarding">Manage organizations</Link>
          <SignOutButton />
        </nav>
      </header>
      <Outlet />
    </div>
  );
}
