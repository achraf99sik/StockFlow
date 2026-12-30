import { createFileRoute, Link } from '@tanstack/react-router';
import {
  AccountSessions,
  SignOutButton,
  requireAuthenticated,
} from '@auth/index.js';
import { AuthLayout } from '@shared/ui/templates/AuthLayout.js';

export const Route = createFileRoute('/account')({
  beforeLoad: ({ context, location }) => {
    requireAuthenticated(context.store.getState().session, location.href);
  },
  component: AccountPage,
});

function AccountPage() {
  return (
    <AuthLayout
      width="xl"
      title="Account settings"
      description="Review signed-in devices and manage your StockFlow account."
      footer={
        <nav
          aria-label="Account pages"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/">Workspace</Link>
            <Link to="/onboarding">Organizations</Link>
            <Link to="/invitations/accept">Accept invitation</Link>
          </div>
          <SignOutButton />
        </nav>
      }
    >
      <AccountSessions />
    </AuthLayout>
  );
}
