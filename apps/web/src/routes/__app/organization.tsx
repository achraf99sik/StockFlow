import { createFileRoute } from '@tanstack/react-router';
import { requirePermission } from '@auth/model/guards.js';
import { OrganizationAdministration } from '@organizations/components/OrganizationAdministration.js';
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
