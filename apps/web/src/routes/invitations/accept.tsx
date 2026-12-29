import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import {
  AcceptInvitationForm,
  requireAuthenticated,
} from '@auth/index.js';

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
    <main>
      <h1>Accept organization invitation</h1>
      <p>
        Enter the invitation token you received. The invitation email must
        match your signed-in account.
      </p>
      <AcceptInvitationForm initialToken={search.token ?? ''} />
      <p>
        <Link to="/onboarding">Go to organization onboarding</Link>
      </p>
    </main>
  );
}
