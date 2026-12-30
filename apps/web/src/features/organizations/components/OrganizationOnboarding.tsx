import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2, Plus } from 'lucide-react';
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
    <section className="border-0 bg-transparent p-0 shadow-none">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="hero-surface relative overflow-hidden rounded-2xl border border-white/10 p-6 text-rose-50 shadow-card sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 top-10 h-44 w-44 rounded-full bg-brand-500/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-10 h-52 w-52 rounded-full border border-white/10"
          />
          <div className="relative space-y-6">
            <header className="space-y-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.625rem] font-bold uppercase tracking-[0.18em] text-brand-200">
                <Building2 aria-hidden="true" className="h-3.5 w-3.5" />
                Your workspaces
              </span>
              <h2 className="text-2xl text-white">
                Select an organization
              </h2>
              <p className="text-sm leading-6 text-rose-50/70">
                Continue with an existing workspace you already belong to.
              </p>
            </header>

            {orgsQuery.isPending && (
              <p className="text-sm text-rose-50/65">
                Loading organizations...
              </p>
            )}
            {orgsQuery.isError && (
              <p role="alert">Failed to load organizations.</p>
            )}

            {orgsQuery.data && orgsQuery.data.length > 0 && (
              <ul className="grid gap-2.5">
                {orgsQuery.data.map((org) => (
                  <li key={org.id}>
                    <Button
                      type="button"
                      variant="sidebar"
                      className="group w-full justify-between rounded-xl px-4 py-3 text-left text-sm"
                      disabled={switchMutation.isPending}
                      onClick={() => selectOrg(org.id)}
                    >
                      <span className="flex items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-500/20 text-brand-200">
                          <Building2
                            aria-hidden="true"
                            className="h-4 w-4"
                          />
                        </span>
                        {org.name}
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 text-rose-100/50 transition group-hover:translate-x-0.5 group-hover:text-white"
                      />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            {orgsQuery.data && orgsQuery.data.length === 0 && (
              <p className="rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-5 text-sm leading-6 text-rose-50/70">
                You do not belong to an organization yet. Create your first
                workspace to begin.
              </p>
            )}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-brand-100/80 bg-white p-6 shadow-card sm:p-8">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,#F7374F_0%,#88304E_55%,#522546_100%)]"
          />
          <div className="space-y-6">
            <header className="space-y-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-700 text-white shadow-[0_12px_24px_-14px_rgb(136_48_78/0.9)]">
                <Plus aria-hidden="true" className="h-5 w-5" />
              </span>
              <h2>Create a new organization</h2>
              <p className="text-sm leading-6">
                Set up a fresh workspace for your team&apos;s inventory.
              </p>
            </header>

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void form.handleSubmit();
              }}
            >
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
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

              <p className="text-xs leading-5 text-ink-500">
                Use lowercase letters, numbers, and single hyphens for the slug.
                For example, <code>north-warehouse</code>.
              </p>

              {serverError && <p role="alert">{serverError}</p>}

              <Button
                type="submit"
                variant="primary"
                disabled={
                  createMutation.isPending || switchMutation.isPending
                }
              >
                {createMutation.isPending
                  ? 'Creating...'
                  : 'Create organization'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
