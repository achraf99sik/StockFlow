import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import {
  AcceptInvitationForm,
  requireAuthenticated,
} from '@auth/index.js';
import { AuthLayout } from '@shared/ui/templates/AuthLayout.js';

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
    <AuthLayout
      title="Accept organization invitation"
      description="Enter the invitation token you received. The invitation email must match your signed-in account."
      footer={
        <p>
          <Link to="/onboarding">Go to organization onboarding</Link>
        </p>
      }
    >
      <AcceptInvitationForm initialToken={search.token ?? ''} />
    </AuthLayout>
  );
}
