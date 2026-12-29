import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';
import { OrganizationAdministration } from '@organizations/index.js';

export const Route = createFileRoute('/__app/organization')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'org.read');
  },
  component: OrganizationPage,
});

function OrganizationPage() {
  return (
    <main>
      <h1>Organization settings</h1>
      <p>
        Manage the active organization profile, roles, and member access.
      </p>
      <OrganizationAdministration />
    </main>
  );
}
