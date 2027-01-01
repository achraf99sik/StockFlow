import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { requireAuthenticated } from '@auth/model/guards.js';
import { organizationsQueryOptions } from '@organizations/api/organizations.queries.js';
import { OrganizationOnboarding } from '@organizations/components/OrganizationOnboarding.js';
import { WorkspaceShell } from '../app/WorkspaceShell.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

const onboardingSearchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute('/onboarding')({
  validateSearch: onboardingSearchSchema,
  beforeLoad: ({ context, location }) => {
    requireAuthenticated(context.store.getState().session, location.href);
  },
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(organizationsQueryOptions()),
  component: OnboardingPage,
});

function OnboardingPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();

  const handleSelected = () => {
    const target = search.redirect;
    if (target && target.startsWith('/') && !target.startsWith('//')) {
      void navigate({ href: target });
      return;
    }
    void navigate({ to: '/dashboard' });
  };

  return (
    <WorkspaceShell>
      <main className="gap-4 sm:gap-8">
        <PageHeader
          eyebrow="Organizations"
          title="Organization onboarding"
          description="Choose an existing organization to continue, or create a new one for your team."
        />
        <OrganizationOnboarding onSelected={handleSelected} />
      </main>
    </WorkspaceShell>
  );
}
