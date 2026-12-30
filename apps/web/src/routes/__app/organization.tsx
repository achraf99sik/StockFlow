import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/index.js';
import { OrganizationAdministration } from '@organizations/index.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

export const Route = createFileRoute('/__app/organization')({
  beforeLoad: ({ context }) => {
    requirePermission(context.store.getState().session, 'org.read');
  },
  component: OrganizationPage,
});

function OrganizationPage() {
  return (
    <main>
      <PageHeader
        title="Organization settings"
        description="Manage the active organization profile, roles, and member access."
      />
      <OrganizationAdministration />
    </main>
  );
}
