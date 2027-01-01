import { API_PREFIX } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { configureApiClient } from '@shared/api/index.js';
import { sessionSlice } from '@auth/index.js';
import { server } from '../../../test/setup.js';
import { OrganizationSwitcher } from './OrganizationSwitcher.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;

const alphaOrganization = {
  id: '0190f1b2-0000-7000-8000-000000000011',
  name: 'Alpha Supplies',
  slug: 'alpha-supplies',
  timezone: 'UTC',
  defaultCurrency: 'USD',
  allowNegativeStock: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const betaOrganization = {
  id: '0190f1b2-0000-7000-8000-000000000012',
  name: 'Beta Warehouse',
  slug: 'beta-warehouse',
  timezone: 'UTC',
  defaultCurrency: 'USD',
  allowNegativeStock: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('OrganizationSwitcher', () => {
  it('displays the active organization and switches to the selected one', async () => {
    const user = userEvent.setup();
    let switchBody: unknown;

    configureApiClient({
      baseUrl: API_BASE,
      getAccessToken: () => 'access-token',
    });

    server.use(
      http.get(`${API_BASE}/organizations`, () =>
        HttpResponse.json([alphaOrganization, betaOrganization]),
      ),
      http.post(`${API_BASE}/organizations/switch`, async ({ request }) => {
        switchBody = await request.json();
        return HttpResponse.json({
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
          accessExpiresIn: 900,
          organization: betaOrganization,
        });
      }),
    );

    const store = configureStore({
      reducer: { session: sessionSlice.reducer },
      preloadedState: {
        session: {
          accessToken: 'access-token',
          refreshToken: 'refresh-token',
          activeOrgId: alphaOrganization.id,
          memberships: [
            {
              organizationId: alphaOrganization.id,
              memberId: '0190f1b2-0000-7000-8000-000000000021',
              roles: ['OWNER'],
              permissions: ['org.read', 'catalog.read'],
            },
            {
              organizationId: betaOrganization.id,
              memberId: '0190f1b2-0000-7000-8000-000000000022',
              roles: ['VIEWER'],
              permissions: ['org.read', 'catalog.read'],
            },
          ],
          status: 'authenticated' as const,
        },
      },
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <OrganizationSwitcher />
        </QueryClientProvider>
      </Provider>,
    );

    expect(
      await screen.findByText('Alpha Supplies', { selector: 'strong' }),
    ).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText('Switch organization'),
      betaOrganization.id,
    );
    await user.click(screen.getByRole('button', { name: 'Switch' }));

    await waitFor(() => {
      expect(store.getState().session.activeOrgId).toBe(betaOrganization.id);
    });
    expect(switchBody).toEqual({ organizationId: betaOrganization.id });
    expect(store.getState().session.accessToken).toBe('new-access-token');
    expect(
      await screen.findByText('Beta Warehouse', { selector: 'strong' }),
    ).toBeInTheDocument();
  });
});
