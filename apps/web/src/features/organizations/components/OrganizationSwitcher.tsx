import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Building2 } from 'lucide-react';
import { selectActiveOrgId, type SessionState } from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import {
  organizationsQueryOptions,
  useSwitchOrganizationMutation,
} from '../api/organizations.queries.js';

export function OrganizationSwitcher() {
  const activeOrgId = useSelector((state: { session: SessionState }) =>
    selectActiveOrgId(state),
  );
  const organizationsQuery = useQuery(organizationsQueryOptions());
  const switchMutation = useSwitchOrganizationMutation();
  const [requestedOrgId, setRequestedOrgId] = useState<string | null>(null);

  const organizations = organizationsQuery.data ?? [];
  const activeOrganization = organizations.find(
    (organization) => organization.id === activeOrgId,
  );
  const selectedOrgId = requestedOrgId ?? activeOrgId ?? '';
  const canSwitch =
    Boolean(selectedOrgId) &&
    selectedOrgId !== activeOrgId &&
    !switchMutation.isPending;
  const error = formatApiError(
    switchMutation.error,
    'Failed to switch organization.',
  );

  const activeOrganizationLabel =
    activeOrganization?.name ??
    (organizationsQuery.isPending ? 'Loading...' : 'Unknown organization');

  return (
    <section aria-label="Active organization" className="space-y-2.5">
      <p className="flex items-start gap-2 text-xs font-medium text-slate-500">
        <Building2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Active organization:{' '}
          <strong className="block text-sm font-semibold text-slate-900">
            {activeOrganizationLabel}
          </strong>
        </span>
      </p>

      {organizationsQuery.isError && (
        <p role="alert">Failed to load organizations.</p>
      )}

      {organizations.length > 0 && (
        <form
          className="flex items-end gap-2 space-y-0"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSwitch) return;
            switchMutation.mutate(
              { organizationId: selectedOrgId },
              { onSettled: () => setRequestedOrgId(null) },
            );
          }}
        >
          <div className="min-w-0 flex-1">
            <label htmlFor="organization-switcher" className="sr-only">
              Switch organization
            </label>
            <select
              id="organization-switcher"
              name="organizationId"
              value={selectedOrgId}
              disabled={switchMutation.isPending}
              onChange={(event) => {
                setRequestedOrgId(event.target.value);
                switchMutation.reset();
              }}
            >
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" variant="secondary" size="sm" disabled={!canSwitch}>
            {switchMutation.isPending ? 'Switching...' : 'Switch'}
          </Button>
        </form>
      )}

      {error && <p role="alert">{error}</p>}
    </section>
  );
}
