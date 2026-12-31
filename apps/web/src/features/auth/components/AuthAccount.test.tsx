import { API_PREFIX } from '@stockflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { configureApiClient } from '@shared/api/index.js';
import { server } from '@test/setup.js';
import type { ActiveSession } from '../api/auth.queries.js';
import { AcceptInvitationForm } from './AcceptInvitationForm.js';
import { AccountSessions } from './AccountSessions.js';
import { ForgotPasswordForm } from './ForgotPasswordForm.js';
import { ResetPasswordForm } from './ResetPasswordForm.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;
const organizationId = '0190f1b2-0000-7000-8000-000000000001';
const secondOrganizationId = '0190f1b2-0000-7000-8000-000000000002';
const memberId = '0190f1b2-0000-7000-8000-000000000011';
const sessionId = '0190f1b2-0000-7000-8000-000000000021';
const secondSessionId = '0190f1b2-0000-7000-8000-000000000022';
const deviceId = '0190f1b2-0000-7000-8000-000000000031';
const createdAt = '2026-02-01T09:00:00.000Z';
const expiresAt = '2026-03-01T09:00:00.000Z';

const firstSession: ActiveSession = {
  id: sessionId,
  organizationId,
  organizationName: 'Alpha Supplies',
  deviceId: null,
  deviceName: null,
  expiresAt,
  createdAt,
  lastUsedAt: '2026-02-01T10:00:00.000Z',
};

const secondSession: ActiveSession = {
  id: secondSessionId,
  organizationId: secondOrganizationId,
  organizationName: 'Beta Supplies',
  deviceId,
  deviceName: 'Warehouse tablet',
  expiresAt,
  createdAt,
  lastUsedAt: null,
};

function configureClient() {
  configureApiClient({
    baseUrl: API_BASE,
    getAccessToken: () => 'access-token',
  });
}

function renderWithQueryClient(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

describe('password recovery forms', () => {
  it('validates and requests password reset instructions', async () => {
    const user = userEvent.setup();
    configureClient();
    let body: unknown;

    server.use(
      http.post(`${API_BASE}/auth/password-reset/request`, async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithQueryClient(<ForgotPasswordForm />);

    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.click(
      screen.getByRole('button', { name: 'Send reset instructions' }),
    );
    expect(
      await screen.findByText('Enter a valid email address.'),
    ).toBeInTheDocument();
    expect(body).toBeUndefined();

    await user.clear(screen.getByLabelText('Email'));
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.click(
      screen.getByRole('button', { name: 'Send reset instructions' }),
    );

    expect(
      await screen.findByText(
        'If an account exists for that email, a password reset link has been sent.',
      ),
    ).toBeInTheDocument();
    expect(body).toEqual({ email: 'ada@example.com' });
  });

  it('confirms matching passwords and resets the password', async () => {
    const user = userEvent.setup();
    configureClient();
    let body: unknown;

    server.use(
      http.post(`${API_BASE}/auth/password-reset`, async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithQueryClient(<ResetPasswordForm initialToken="reset-token" />);

    expect(screen.getByLabelText('Reset token')).toHaveValue('reset-token');
    await user.type(screen.getByLabelText('New password'), 'secret-pass');
    await user.type(
      screen.getByLabelText('Confirm new password'),
      'different-pass',
    );
    await user.click(screen.getByRole('button', { name: 'Reset password' }));
    expect(
      await screen.findByText('Passwords do not match.'),
    ).toBeInTheDocument();
    expect(body).toBeUndefined();

    await user.clear(screen.getByLabelText('Confirm new password'));
    await user.type(
      screen.getByLabelText('Confirm new password'),
      'secret-pass',
    );
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(
      await screen.findByText(
        'Password updated. You can now sign in with your new password.',
      ),
    ).toBeInTheDocument();
    expect(body).toEqual({
      token: 'reset-token',
      password: 'secret-pass',
    });
  });
});

describe('AcceptInvitationForm', () => {
  it('accepts an invitation and shows the accepted organization and member names', async () => {
    const user = userEvent.setup();
    configureClient();
    let body: unknown;

    server.use(
      http.post(`${API_BASE}/auth/invitations/accept`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          organizationId,
          organizationName: 'Alpha Supplies',
          memberId,
          memberName: 'Ada Lovelace',
        });
      }),
    );

    renderWithQueryClient(
      <AcceptInvitationForm initialToken="invite-token" />,
    );

    expect(screen.getByLabelText('Invitation token')).toHaveValue(
      'invite-token',
    );
    await user.click(
      screen.getByRole('button', { name: 'Accept invitation' }),
    );

    expect(
      await screen.findByText('Invitation accepted.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Alpha Supplies')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.queryByText(organizationId)).not.toBeInTheDocument();
    expect(screen.queryByText(memberId)).not.toBeInTheDocument();
    expect(body).toEqual({ token: 'invite-token' });
  });
});

describe('AccountSessions', () => {
  it('lists active sessions and revokes a selected session', async () => {
    const user = userEvent.setup();
    configureClient();
    let revoked = false;
    let revokedSessionId: string | undefined;

    server.use(
      http.get(`${API_BASE}/auth/sessions`, () =>
        HttpResponse.json(revoked ? [secondSession] : [firstSession, secondSession]),
      ),
      http.delete(`${API_BASE}/auth/sessions/:sessionId`, ({ params }) => {
        revoked = true;
        revokedSessionId = String(params.sessionId);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderWithQueryClient(<AccountSessions />);

    expect(await screen.findByText('Alpha Supplies')).toBeInTheDocument();
    expect(screen.getByText('Beta Supplies')).toBeInTheDocument();
    expect(screen.getByText('Warehouse tablet')).toBeInTheDocument();
    expect(screen.queryByText(organizationId)).not.toBeInTheDocument();
    expect(screen.queryByText(secondOrganizationId)).not.toBeInTheDocument();
    expect(screen.queryByText(deviceId)).not.toBeInTheDocument();
    expect(
      screen.getAllByText(new Date(createdAt).toLocaleString()),
    ).toHaveLength(2);
    expect(screen.getByText('Never')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', {
        name: 'Revoke session for Alpha Supplies',
      }),
    );

    await waitFor(() => {
      expect(screen.queryByText('Alpha Supplies')).not.toBeInTheDocument();
    });
    expect(revokedSessionId).toBe(sessionId);
    expect(
      screen.getByText('Session revoked.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Beta Supplies')).toBeInTheDocument();
  });
});
