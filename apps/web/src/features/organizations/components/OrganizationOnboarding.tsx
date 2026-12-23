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
const defaultValues: CreateOrganizationBody = { name: '', slug: '' };

function formatFieldError(error: unknown): string {
    if (typeof error === 'string') return error;
    if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
        return error.message;
    }
    return 'Invalid value';
}

export interface OrganizationOnboardingProps {
    onSelected: (orgId: string) => void;
}

export function OrganizationOnboarding({ onSelected }: OrganizationOnboardingProps) {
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

    const serverError = formatApiError(createMutation.error ?? switchMutation.error);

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
                        <div>
                            <label htmlFor="org-name">Organization name</label>
                            <input
                                id="org-name"
                                name="name"
                                type="text"
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) => field.handleChange(e.target.value)}
                            />
                            {field.state.meta.errors.length > 0 && (
                                <p role="alert">
                                    {field.state.meta.errors.map(formatFieldError).join(', ')}
                                </p>
                            )}
                        </div>
                    )}
                </form.Field>

                <form.Field name="slug">
                    {(field) => (
                        <div>
                            <label htmlFor="org-slug">Organization slug</label>
                            <input
                                id="org-slug"
                                name="slug"
                                type="text"
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) => field.handleChange(e.target.value)}
                            />
                            {field.state.meta.errors.length > 0 && (
                                <p role="alert">
                                    {field.state.meta.errors.map(formatFieldError).join(', ')}
                                </p>
                            )}
                        </div>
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
