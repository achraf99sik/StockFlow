import { API_PREFIX } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { sessionSlice } from '@auth/index.js';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import type { Organization } from '../api/organizations.queries.js';
import { OrganizationAdministration } from './OrganizationAdministration.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const memberId = '0190f1b2-0000-7000-8000-000000000011';
const roleId = '0190f1b2-0000-7000-8000-000000000031';

const organization: Organization = {
  id: organizationId,
  name: 'Alpha Supplies',
  slug: 'alpha-supplies',
  timezone: 'UTC',
  defaultCurrency: 'USD',
  allowNegativeStock: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function renderAdministration(permissions: string[]) {
  configureApiClient({
    baseUrl: API_BASE,
    getAccessToken: () => 'access-token',
  });

  const store = configureStore({
    reducer: { session: sessionSlice.reducer },
    preloadedState: {
      session: {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        activeOrgId: organizationId,
        memberships: [
          {
            organizationId,
            memberId,
            roles: ['OWNER'],
            permissions,
          },
        ],
        status: 'authenticated' as const,
      },
    },
  });
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <OrganizationAdministration />
      </QueryClientProvider>
    </Provider>,
  );
}

describe('OrganizationAdministration', () => {
  it('updates settings, deactivates the organization, and manages roles and members', async () => {
    const user = userEvent.setup();
    let currentOrganization = organization;
    let deactivated = false;
    let updateRequest:
      | { organizationId: string; body: unknown }
      | undefined;
    let deactivatedId: string | undefined;
    let assignRoleRequest:
      | { memberId: string; body: unknown }
      | undefined;
    let rolePermissionsRequest:
      | { roleId: string; body: unknown }
      | undefined;
    let suspendRequest:
      | { memberId: string; suspended: boolean }
      | undefined;

    server.use(
      http.get(`${API_BASE}/organizations`, () =>
        HttpResponse.json(deactivated ? [] : [currentOrganization]),
      ),
      http.get(`${API_BASE}/auth/members`, () =>
        HttpResponse.json([
          {
            id: memberId,
            email: 'ada@example.com',
            firstName: 'Ada',
            lastName: 'Lovelace',
            status: 'ACTIVE',
            roles: ['OWNER'],
          },
        ]),
      ),
      http.get(`${API_BASE}/auth/roles`, () =>
        HttpResponse.json([
          {
            id: roleId,
            key: 'ADMIN',
            name: 'Administrator',
            description: 'Administrative access',
            permissions: ['org.read'],
          },
        ]),
      ),
      http.put(
        `${API_BASE}/organizations/:organizationId`,
        async ({ request, params }) => {
          const body = (await request.json()) as Record<string, unknown>;
          updateRequest = {
            organizationId: String(params.organizationId),
            body,
          };
          currentOrganization = {
            ...currentOrganization,
            name: String(body.name),
            timezone: String(body.timezone),
            defaultCurrency: String(body.defaultCurrency),
            allowNegativeStock: Boolean(body.allowNegativeStock),
            updatedAt: '2026-02-02T00:00:00.000Z',
          };
          return HttpResponse.json(currentOrganization);
        },
      ),
      http.delete(
        `${API_BASE}/organizations/:organizationId`,
        ({ params }) => {
          deactivated = true;
          deactivatedId = String(params.organizationId);
          return new HttpResponse(null, { status: 204 });
        },
      ),
      http.post(
        `${API_BASE}/auth/members/:memberId/roles`,
        async ({ request, params }) => {
          assignRoleRequest = {
            memberId: String(params.memberId),
            body: await request.json(),
          };
          return new HttpResponse(null, { status: 204 });
        },
      ),
      http.put(
        `${API_BASE}/auth/roles/:roleId/permissions`,
        async ({ request, params }) => {
          rolePermissionsRequest = {
            roleId: String(params.roleId),
            body: await request.json(),
          };
          return new HttpResponse(null, { status: 204 });
        },
      ),
      http.post(
        `${API_BASE}/auth/members/:memberId/suspend`,
        ({ params }) => {
          suspendRequest = {
            memberId: String(params.memberId),
            suspended: true,
          };
          return new HttpResponse(null, { status: 204 });
        },
      ),
    );

    renderAdministration([
      'org.read',
      'org.configure',
      'roles.manage',
      'members.manage',
    ]);

    const nameInput = await screen.findByLabelText('Organization name');
    expect(nameInput).toHaveValue('Alpha Supplies');
    await user.clear(nameInput);
    await user.type(nameInput, 'Alpha Supply Co');
    await user.click(screen.getByLabelText('Allow negative stock'));
    await user.click(
      screen.getByRole('button', { name: 'Save organization settings' }),
    );

    await waitFor(() => {
      expect(updateRequest).toEqual({
        organizationId,
        body: {
          name: 'Alpha Supply Co',
          timezone: 'UTC',
          defaultCurrency: 'USD',
          allowNegativeStock: true,
        },
      });
    });
    expect(
      await screen.findByText('Organization "Alpha Supply Co" updated.'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Deactivate organization' }),
    );
    expect(
      screen.getByText(
        'Are you sure you want to deactivate this organization?',
      ),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Confirm deactivation' }),
    );

    await waitFor(() => {
      expect(deactivatedId).toBe(organizationId);
    });
    expect(
      await screen.findByText('Organization "Alpha Supply Co" deactivated.'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Active organization not found.'),
    ).toBeInTheDocument();

    await screen.findByRole('option', {
      name: 'Ada Lovelace (ada@example.com)',
    });
    await waitFor(() => {
      expect(
        screen.getAllByRole('option', { name: 'Administrator (ADMIN)' }),
      ).toHaveLength(2);
    });
    await user.selectOptions(
      screen.getByLabelText('Member to assign'),
      memberId,
    );
    await user.selectOptions(
      screen.getByLabelText('Role to assign'),
      roleId,
    );
    await user.click(screen.getByRole('button', { name: 'Assign role' }));

    await waitFor(() => {
      expect(assignRoleRequest).toEqual({
        memberId,
        body: { roleId },
      });
    });
    expect(await screen.findByText('Role assigned.')).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText('Role to configure'),
      roleId,
    );
    await user.click(
      screen.getByRole('checkbox', { name: /org\.read/ }),
    );
    await user.click(
      screen.getByRole('checkbox', { name: /inventory\.read/ }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Update role permissions' }),
    );

    await waitFor(() => {
      expect(rolePermissionsRequest).toEqual({
        roleId,
        body: { permissionKeys: ['org.read', 'inventory.read'] },
      });
    });
    expect(
      await screen.findByText('Role permissions updated.'),
    ).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText('Member to suspend'),
      memberId,
    );
    await user.click(
      screen.getByRole('button', { name: 'Suspend member' }),
    );

    await waitFor(() => {
      expect(suspendRequest).toEqual({ memberId, suspended: true });
    });
    expect(
      await screen.findByText('Member suspended.'),
    ).toBeInTheDocument();
  });

  it('shows read-only organization details without administrative permissions', async () => {
    server.use(
      http.get(`${API_BASE}/organizations`, () =>
        HttpResponse.json([organization]),
      ),
    );

    renderAdministration(['org.read']);

    expect(await screen.findByText('Alpha Supplies')).toBeInTheDocument();
    expect(screen.getByText('UTC')).toBeInTheDocument();
    expect(screen.getByText('USD')).toBeInTheDocument();
    expect(screen.getByText('No')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Updating organization settings requires org.configure permission.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Save organization settings' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Managing roles and members requires roles.manage or members.manage permission.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Assign role' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Suspend member' }),
    ).not.toBeInTheDocument();
  });

  it('gates member suspension independently from role management', async () => {
    server.use(
      http.get(`${API_BASE}/organizations`, () =>
        HttpResponse.json([organization]),
      ),
      http.get(`${API_BASE}/auth/members`, () =>
        HttpResponse.json([
          {
            id: memberId,
            email: 'ada@example.com',
            firstName: 'Ada',
            lastName: 'Lovelace',
            status: 'ACTIVE',
            roles: ['OWNER'],
          },
        ]),
      ),
    );

    renderAdministration(['org.read', 'members.manage']);

    expect(
      await screen.findByRole('button', { name: 'Suspend member' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Assign role' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Update role permissions' }),
    ).not.toBeInTheDocument();
  });
});
