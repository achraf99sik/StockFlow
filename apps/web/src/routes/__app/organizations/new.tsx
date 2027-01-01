import { createFileRoute } from '@tanstack/react-router';
import { OrganizationCreation } from '@organizations/components/OrganizationCreation.js';
import { PageHeader } from '@shared/ui/PageHeader.js';

export const Route = createFileRoute('/__app/organizations/new')({
  component: CreateOrganizationPage,
});

function CreateOrganizationPage() {
  return (
    <main>
      <PageHeader
        title="Create organization"
        description="Set up another workspace and switch to it as soon as it is created."
      />
      <OrganizationCreation />
    </main>
  );
}
