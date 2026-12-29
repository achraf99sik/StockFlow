import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { CreateOrganizationRequestSchema } from '@stockflow/contracts';
import {
  organizationsQueryOptions,
  useCreateOrganizationMutation,
  useSwitchOrganizationMutation,
  type CreateOrganizationBody,
} from '../api/organizations.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import { TextField } from '@shared/ui/FormFields.js';
const defaultValues: CreateOrganizationBody = { name: '', slug: '' };

export interface OrganizationOnboardingProps {
  onSelected: (orgId: string) => void;
}

export function OrganizationOnboarding({
  onSelected,
}: OrganizationOnboardingProps) {
  const orgsQuery = useQuery(organizationsQueryOptions());
  const createMutation = useCreateOrganizationMutation();
  const switchMutation = useSwitchOrganizationMutation();

  const selectOrg = (organizationId: string) => {
    switchMutation.mutate(
      { organizationId },
      { onSuccess: () => onSelected(organizationId) },
    );
  };

  const form = useForm({
    defaultValues,
    validators: { onSubmit: CreateOrganizationRequestSchema },
    onSubmit: ({ value }) => {
      createMutation.mutate(value, {
        onSuccess: (created) => selectOrg(created.id),
      });
    },
  });

  const serverError = formatApiError(
    createMutation.error ?? switchMutation.error,
  );

  return (
    <section>
      <h2>Select an organization</h2>

      {orgsQuery.isPending && <p>Loading organizations...</p>}
      {orgsQuery.isError && <p role="alert">Failed to load organizations.</p>}

      {orgsQuery.data && orgsQuery.data.length > 0 && (
        <ul>
          {orgsQuery.data.map((org) => (
            <li key={org.id}>
              <button
                type="button"
                disabled={switchMutation.isPending}
                onClick={() => selectOrg(org.id)}
              >
                {org.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <h2>Create a new organization</h2>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="name">
          {(field) => (
            <TextField
              id="org-name"
              name="name"
              label="Organization name"
              field={field}
            />
          )}
        </form.Field>

        <form.Field name="slug">
          {(field) => (
            <TextField
              id="org-slug"
              name="slug"
              label="Organization slug"
              field={field}
            />
          )}
        </form.Field>

        {serverError && <p role="alert">{serverError}</p>}

        <button
          type="submit"
          disabled={createMutation.isPending || switchMutation.isPending}
        >
          {createMutation.isPending ? 'Creating...' : 'Create organization'}
        </button>
      </form>
    </section>
  );
}
