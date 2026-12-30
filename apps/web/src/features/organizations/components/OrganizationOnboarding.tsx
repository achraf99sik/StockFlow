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
import { Button } from '@shared/ui/Button.js';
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
      <div className="space-y-3">
        <header className="space-y-1">
          <h2>Select an organization</h2>
          <p>Continue with an existing workspace you already belong to.</p>
        </header>

        {orgsQuery.isPending && (
          <p className="text-slate-500">Loading organizations...</p>
        )}
        {orgsQuery.isError && <p role="alert">Failed to load organizations.</p>}

        {orgsQuery.data && orgsQuery.data.length > 0 && (
          <ul className="grid gap-2">
            {orgsQuery.data.map((org) => (
              <li key={org.id}>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full justify-between"
                  disabled={switchMutation.isPending}
                  onClick={() => selectOrg(org.id)}
                >
                  {org.name}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-4 border-t border-slate-200 pt-5">
        <header className="space-y-1">
          <h2>Create a new organization</h2>
          <p>Set up a fresh workspace for your team's inventory.</p>
        </header>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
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
          </div>

          {serverError && <p role="alert">{serverError}</p>}

          <Button
            type="submit"
            variant="primary"
            disabled={createMutation.isPending || switchMutation.isPending}
          >
            {createMutation.isPending ? 'Creating...' : 'Create organization'}
          </Button>
        </form>
      </div>
    </section>
  );
}
