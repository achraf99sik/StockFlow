import { createFileRoute, Link } from '@tanstack/react-router';
import {
  AccountSessions,
  SignOutButton,
  requireAuthenticated,
} from '@auth/index.js';

export const Route = createFileRoute('/account')({
  beforeLoad: ({ context, location }) => {
    requireAuthenticated(context.store.getState().session, location.href);
  },
  component: AccountPage,
});

function AccountPage() {
  return (
    <main>
      <h1>Account settings</h1>
      <nav aria-label="Account pages">
        <Link to="/">Workspace</Link>
        <Link to="/onboarding">Organizations</Link>
        <Link to="/invitations/accept">Accept invitation</Link>
      </nav>
      <AccountSessions />
      <SignOutButton />
    </main>
  );
}
