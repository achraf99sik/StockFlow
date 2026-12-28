import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireActiveOrganization, SignOutButton } from '@auth/index.js';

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
        <nav>
          <a href="/">Home</a>
          <a href="/onboarding">Switch organization</a>
          <SignOutButton />
        </nav>
      </header>
      <Outlet />
    </div>
  );
}
