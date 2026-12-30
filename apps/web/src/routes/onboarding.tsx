import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { requireAuthenticated } from '@auth/index.js';
import {
  OrganizationOnboarding,
  organizationsQueryOptions,
} from '@organizations/index.js';
import { AuthLayout } from '@shared/ui/templates/AuthLayout.js';

const onboardingSearchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute('/onboarding')({
  validateSearch: onboardingSearchSchema,
  beforeLoad: ({ context, location }) => {
    requireAuthenticated(context.store.getState().session, location.href);
  },
  loader: ({ context }) =>
    context.queryClient.query(organizationsQueryOptions()),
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
    void navigate({ to: '/' });
  };

  return (
    <AuthLayout
      width="lg"
      title="Organization onboarding"
      description="Choose an existing organization to continue, or create a new one for your team."
      footer={
        <nav
          aria-label="Onboarding links"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <Link to="/invitations/accept">Accept an invitation</Link>
          <Link to="/account">Account settings</Link>
        </nav>
      }
    >
      <OrganizationOnboarding onSelected={handleSelected} />
    </AuthLayout>
  );
}
