import { createFileRoute, useNavigate } from '@tanstack/react-router';
import {
  OrganizationOnboarding,
  organizationsQueryOptions,
} from '@organizations/index.js';

export const Route = createFileRoute('/onboarding')({
  loader: ({ context }) =>
    context.queryClient.query(organizationsQueryOptions()),
  component: OnboardingPage,
});

function OnboardingPage() {
  const navigate = useNavigate();

  return (
    <main>
      <h1>Organization onboarding</h1>
      <OrganizationOnboarding onSelected={() => void navigate({ to: '/' })} />
    </main>
  );
}
