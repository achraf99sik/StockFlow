import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { AcceptInvitationForm } from '@auth/components/AcceptInvitationForm.js';
import { requireAuthenticated } from '@auth/model/guards.js';
import { WorkspaceShell } from '../../app/WorkspaceShell.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

const acceptInvitationSearchSchema = z.object({
  token: z.string().optional(),
});

export const Route = createFileRoute('/invitations/accept')({
  validateSearch: acceptInvitationSearchSchema,
  beforeLoad: ({ context, location }) => {
    requireAuthenticated(context.store.getState().session, location.href);
  },
  component: AcceptInvitationPage,
});

function AcceptInvitationPage() {
  const search = Route.useSearch();

  return (
    <WorkspaceShell>
      <main className="gap-4 sm:gap-8">
        <PageHeader
          eyebrow="Invitations"
          title="Accept organization invitation"
          description="Enter the invitation token you received. The invitation email must match your signed-in account."
        />
        <section className="max-w-2xl">
          <AcceptInvitationForm initialToken={search.token ?? ''} />
          <p className="text-sm">
            <Link to="/onboarding">Go to organization onboarding</Link>
          </p>
        </section>
      </main>
    </WorkspaceShell>
  );
}
