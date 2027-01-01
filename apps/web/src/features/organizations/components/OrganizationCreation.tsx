import { useForm } from '@tanstack/react-form';
import { useNavigate } from '@tanstack/react-router';
import { CreateOrganizationRequestSchema } from '@stockflow/contracts';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { TextField } from '@shared/ui/FormFields.js';
import {
  useCreateOrganizationMutation,
  useSwitchOrganizationMutation,
  type CreateOrganizationBody,
} from '../api/organizations.queries.js';

const defaultValues: CreateOrganizationBody = { name: '', slug: '' };

export function OrganizationCreation() {
  const navigate = useNavigate();
  const createMutation = useCreateOrganizationMutation();
  const switchMutation = useSwitchOrganizationMutation();

  const form = useForm({
    defaultValues,
    validators: { onSubmit: CreateOrganizationRequestSchema },
    onSubmit: ({ value }) => {
      createMutation.mutate(value, {
        onSuccess: (created) => {
          switchMutation.mutate(
            { organizationId: created.id },
            {
              onSuccess: () => {
                void navigate({ to: '/dashboard' });
              },
            },
          );
        },
      });
    },
  });

  const serverError = formatApiError(
    createMutation.error ?? switchMutation.error,
    'Failed to create organization.',
  );
  const isPending = createMutation.isPending || switchMutation.isPending;

  return (
    <section>
      <header className="space-y-1">
        <h2>Organization details</h2>
        <p>
          Create a fresh workspace for your team. You will become its owner and
          can invite members once it is ready.
        </p>
      </header>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <form.Field name="name">
            {(field) => (
              <TextField
                id="workspace-org-name"
                name="name"
                label="Organization name"
                field={field}
              />
            )}
          </form.Field>

          <form.Field name="slug">
            {(field) => (
              <TextField
                id="workspace-org-slug"
                name="slug"
                label="Organization slug"
                field={field}
              />
            )}
          </form.Field>
        </div>

        <p className="text-xs leading-5 text-ink-500">
          Use lowercase letters, numbers, and single hyphens for the slug. For
          example, <code>north-warehouse</code>.
        </p>

        {serverError && <p role="alert">{serverError}</p>}

        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? 'Creating...' : 'Create organization'}
        </Button>
      </form>
    </section>
  );
}
