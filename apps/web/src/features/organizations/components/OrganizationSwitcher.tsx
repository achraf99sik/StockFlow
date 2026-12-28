import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { selectActiveOrgId, type SessionState } from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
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
    <section aria-label="Active organization">
      <p>
        Active organization:{' '}
        <strong>{activeOrganizationLabel}</strong>
      </p>

      {organizationsQuery.isError && (
        <p role="alert">Failed to load organizations.</p>
      )}

      {organizations.length > 0 && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSwitch) return;
            switchMutation.mutate(
              { organizationId: selectedOrgId },
              { onSettled: () => setRequestedOrgId(null) },
            );
          }}
        >
          <label htmlFor="organization-switcher">Switch organization</label>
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
          <button type="submit" disabled={!canSwitch}>
            {switchMutation.isPending ? 'Switching...' : 'Switch'}
          </button>
        </form>
      )}

      {error && <p role="alert">{error}</p>}
    </section>
  );
}
