import { AcceptInvitationRequestSchema } from '@stockflow/contracts';
import { useForm } from '@tanstack/react-form';
import { useAcceptInvitationMutation } from '@auth/api/auth.queries.js';
import { formatApiError } from '@shared/api/errors.js';
import { formatAuthFieldError } from '../model/auth.forms.js';

export interface AcceptInvitationFormProps {
  initialToken?: string;
}

export function AcceptInvitationForm({
  initialToken = '',
}: AcceptInvitationFormProps) {
  const acceptInvitation = useAcceptInvitationMutation();

  const form = useForm({
    defaultValues: { token: initialToken },
    validators: { onSubmit: AcceptInvitationRequestSchema },
    onSubmit: ({ value }) => {
      acceptInvitation.mutate({ token: value.token.trim() });
    },
  });

  const serverError = formatApiError(
    acceptInvitation.error,
    'Failed to accept invitation.',
  );

  if (acceptInvitation.isSuccess) {
    return (
      <section>
        <p role="status">Invitation accepted.</p>
        <dl>
          <dt>Organization ID</dt>
          <dd>
            <code>{acceptInvitation.data.organizationId}</code>
          </dd>
          <dt>Member ID</dt>
          <dd>
            <code>{acceptInvitation.data.memberId}</code>
          </dd>
        </dl>
        <p>
          Return to organization onboarding to switch into the organization.
          Sign out and sign in again to refresh your memberships and
          permissions.
        </p>
      </section>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="token">
        {(field) => (
          <div>
            <label htmlFor="accept-invitation-token">Invitation token</label>
            <input
              id="accept-invitation-token"
              name="token"
              type="text"
              autoComplete="off"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors
                  .map(formatAuthFieldError)
                  .join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={acceptInvitation.isPending}>
        {acceptInvitation.isPending ? 'Accepting...' : 'Accept invitation'}
      </button>
    </form>
  );
}
