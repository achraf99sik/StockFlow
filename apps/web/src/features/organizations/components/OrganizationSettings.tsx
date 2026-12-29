import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import { z } from 'zod';
import { useHasPermission, selectActiveOrgId, type SessionState } from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
import {
  organizationsQueryOptions,
  useConfigureOrganizationMutation,
  useDeactivateOrganizationMutation,
} from '../api/organizations.queries.js';
import type { OrganizationSettingsFormValues } from '../model/access-control.js';

const OrganizationSettingsFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(120, 'Name must be 120 characters or fewer.'),
  timezone: z
    .string()
    .trim()
    .min(1, 'Timezone is required.')
    .max(64, 'Timezone must be 64 characters or fewer.'),
  defaultCurrency: z
    .string()
    .trim()
    .regex(
      /^[A-Z]{3}$/,
      'Use a 3-letter uppercase currency code (for example USD or MAD).',
    ),
  allowNegativeStock: z.boolean(),
});

function formatFieldError(error: unknown): string {
  if (typeof error === 'string') return error;
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return 'Invalid value';
}

interface OrganizationSettingsFormProps {
  initialValues: OrganizationSettingsFormValues;
  isPending: boolean;
  serverError: string | null;
  onSubmit: (values: OrganizationSettingsFormValues) => void;
}

function OrganizationSettingsForm({
  initialValues,
  isPending,
  serverError,
  onSubmit,
}: OrganizationSettingsFormProps) {
  const form = useForm({
    defaultValues: initialValues,
    validators: { onSubmit: OrganizationSettingsFormSchema },
    onSubmit: ({ value }) => {
      onSubmit(OrganizationSettingsFormSchema.parse(value));
    },
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="name">
        {(field) => (
          <div>
            <label htmlFor="organization-settings-name">Organization name</label>
            <input
              id="organization-settings-name"
              name="name"
              type="text"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="timezone">
        {(field) => (
          <div>
            <label htmlFor="organization-settings-timezone">Timezone</label>
            <input
              id="organization-settings-timezone"
              name="timezone"
              type="text"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="defaultCurrency">
        {(field) => (
          <div>
            <label htmlFor="organization-settings-currency">
              Default currency
            </label>
            <input
              id="organization-settings-currency"
              name="defaultCurrency"
              type="text"
              maxLength={3}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) =>
                field.handleChange(event.target.value.toUpperCase())
              }
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert">
                {field.state.meta.errors.map(formatFieldError).join(', ')}
              </p>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="allowNegativeStock">
        {(field) => (
          <div>
            <label htmlFor="organization-settings-negative-stock">
              <input
                id="organization-settings-negative-stock"
                name="allowNegativeStock"
                type="checkbox"
                checked={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.checked)}
              />
              Allow negative stock
            </label>
          </div>
        )}
      </form.Field>

      {serverError && <p role="alert">{serverError}</p>}

      <button type="submit" disabled={isPending}>
        {isPending ? 'Saving...' : 'Save organization settings'}
      </button>
    </form>
  );
}

export function OrganizationSettings() {
  const activeOrgId = useSelector((state: { session: SessionState }) =>
    selectActiveOrgId(state),
  );
  const organizationsQuery = useQuery(organizationsQueryOptions());
  const configureMutation = useConfigureOrganizationMutation();
  const deactivateMutation = useDeactivateOrganizationMutation();
  const canConfigure = useHasPermission('org.configure');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmingDeactivation, setConfirmingDeactivation] = useState(false);

  const organization = organizationsQuery.data?.find(
    (candidate) => candidate.id === activeOrgId,
  );

  const configureError = formatApiError(
    configureMutation.error,
    'Failed to update organization settings.',
  );
  const deactivateError = formatApiError(
    deactivateMutation.error,
    'Failed to deactivate organization.',
  );

  return (
    <section>
      <h2>Organization profile</h2>
      <p>Update the active organization profile and stock preferences.</p>

      {feedback && <p role="status">{feedback}</p>}
      {organizationsQuery.isPending && (
        <p>Loading organization settings...</p>
      )}
      {organizationsQuery.isError && (
        <p role="alert">
          {formatApiError(
            organizationsQuery.error,
            'Failed to load organization settings.',
          )}
        </p>
      )}
      {organizationsQuery.isSuccess && !organization && (
        <p>Active organization not found.</p>
      )}

      {organization && (
        <>
          <p>
            Slug: <code>{organization.slug}</code>
          </p>

          {canConfigure ? (
            <>
              <OrganizationSettingsForm
                key={`${organization.id}:${organization.updatedAt}`}
                initialValues={{
                  name: organization.name,
                  timezone: organization.timezone,
                  defaultCurrency: organization.defaultCurrency,
                  allowNegativeStock: organization.allowNegativeStock,
                }}
                isPending={configureMutation.isPending}
                serverError={configureError}
                onSubmit={(values) => {
                  setFeedback(null);
                  configureMutation.mutate(
                    { organizationId: organization.id, body: values },
                    {
                      onSuccess: (updated) => {
                        setFeedback(
                          `Organization "${updated.name}" updated.`,
                        );
                      },
                    },
                  );
                }}
              />

              <section>
                <h3>Deactivate organization</h3>
                <p>
                  Deactivating prevents further use of this organization.
                  Existing records are retained.
                </p>
                {deactivateError && <p role="alert">{deactivateError}</p>}
                {!confirmingDeactivation ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      setConfirmingDeactivation(true);
                    }}
                  >
                    Deactivate organization
                  </button>
                ) : (
                  <div>
                    <p>Are you sure you want to deactivate this organization?</p>
                    <button
                      type="button"
                      disabled={deactivateMutation.isPending}
                      onClick={() => {
                        deactivateMutation.mutate(organization.id, {
                          onSuccess: () => {
                            setConfirmingDeactivation(false);
                            setFeedback(
                              `Organization "${organization.name}" deactivated.`,
                            );
                          },
                        });
                      }}
                    >
                      {deactivateMutation.isPending
                        ? 'Deactivating...'
                        : 'Confirm deactivation'}
                    </button>
                    <button
                      type="button"
                      disabled={deactivateMutation.isPending}
                      onClick={() => setConfirmingDeactivation(false)}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              <dl>
                <dt>Name</dt>
                <dd>{organization.name}</dd>
                <dt>Timezone</dt>
                <dd>{organization.timezone}</dd>
                <dt>Default currency</dt>
                <dd>{organization.defaultCurrency}</dd>
                <dt>Allow negative stock</dt>
                <dd>{organization.allowNegativeStock ? 'Yes' : 'No'}</dd>
              </dl>
              <p>
                Updating organization settings requires org.configure
                permission.
              </p>
            </>
          )}
        </>
      )}
    </section>
  );
}
