import { createFileRoute } from '@tanstack/react-router';
import { AccountSessions } from '@auth/components/AccountSessions.js';
import { requireAuthenticated } from '@auth/model/guards.js';
import { WorkspaceShell } from '../app/WorkspaceShell.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

export const Route = createFileRoute('/account')({
  beforeLoad: ({ context, location }) => {
    requireAuthenticated(context.store.getState().session, location.href);
  },
  component: AccountPage,
});

function AccountPage() {
  return (
    <WorkspaceShell>
      <main className="gap-4 sm:gap-8">
        <PageHeader
          eyebrow="Your account"
          title="Account settings"
          description="Review signed-in devices and manage your StockFlow account."
        />
        <AccountSessions />
      </main>
    </WorkspaceShell>
  );
}
