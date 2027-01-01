import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Building2 } from 'lucide-react';
import { selectActiveOrgId, type SessionState } from '@auth/model/session.slice.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { SelectControl } from '@shared/ui/Select.js';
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
    (organizationsQuery.isPending
      ? 'Loading...'
      : organizations.length > 0
        ? 'Select an organization'
        : 'No organization yet');

  return (
    <section aria-label="Active organization" className="space-y-2.5">
      <p className="flex items-start gap-2.5 text-[0.625rem] font-bold uppercase tracking-[0.16em] text-white/55">
        <Building2
          aria-hidden="true"
          className="mt-0.5 h-4 w-4 shrink-0 text-brand-300"
        />
        <span>
          Active organization
          <strong className="mt-1 block truncate font-sans text-sm font-semibold normal-case tracking-normal text-white">
            {activeOrganizationLabel}
          </strong>
        </span>
      </p>

      {organizationsQuery.isError && (
        <p role="alert">Failed to load organizations.</p>
      )}

      {organizations.length > 0 && (
        <form
          className="grid gap-2 space-y-0"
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
            <SelectControl
              id="organization-switcher"
              name="organizationId"
              value={selectedOrgId}
              disabled={switchMutation.isPending}
              className="truncate border-white/20 bg-white/95 py-1.5 text-xs text-ink-900"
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
            </SelectControl>
          </div>
          <Button
            type="submit"
            variant="sidebar"
            size="sm"
            className="w-full"
            disabled={!canSwitch}
          >
            {switchMutation.isPending ? 'Switching...' : 'Switch'}
          </Button>
        </form>
      )}

      {error && <p role="alert">{error}</p>}
    </section>
  );
}
