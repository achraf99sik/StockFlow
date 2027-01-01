import { API_PREFIX, apiContract } from '@stockflow/contracts';
import { configureStore } from '@reduxjs/toolkit';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { server } from '@test/setup.js';
import { createApiClient } from '@shared/api/index.js';
import {
  sessionCleared,
  sessionSlice,
  tokensRefreshed,
} from '@auth/model/session.slice.js';
import { createRefreshCoordinator } from './refresh-coordinator.js';

const API_BASE = `http://localhost:3000${API_PREFIX}`;

const probeEndpoint = {
  method: 'GET',
  path: '/organizations/:orgId/probe',
  requiresAuth: true,
  successStatus: 200,
  contentType: 'application/json' as const,
  request: { params: z.object({ orgId: z.string() }) },
  response: z.object({ ok: z.boolean() }).strict(),
  buildPath: (params?: Record<string, string | number>) =>
    `/organizations/${String(params?.orgId ?? '')}/probe`,
};

describe('FE-03 single-flight 401 refresh', () => {
    it('coalesces concurrent 401s into one refresh call and retries both requests', async () => {
        let refreshCalls = 0;
        let probeCalls = 0;

        server.use(
        http.post(`${API_BASE}${apiContract.auth.refresh.path}`, async () => {
            refreshCalls += 1;
            await new Promise((r) => setTimeout(r, 20));
            return HttpResponse.json({
            accessToken: 'new-access',
            refreshToken: 'new-refresh',
            accessExpiresIn: 900,
            });
        }),
        http.get(`${API_BASE}/organizations/:orgId/probe`, ({ request }) => {
            probeCalls += 1;
            const auth = request.headers.get('authorization');
            if (auth === 'Bearer old-access') {
            return HttpResponse.json(
                {
                statusCode: 401,
                error: 'Unauthorized',
                code: 'AUTH_TOKEN_EXPIRED',
                message: 'Expired',
                },
                { status: 401 },
            );
            }
            expect(auth).toBe('Bearer new-access');
            return HttpResponse.json({ ok: true });
        }),
        );

        const store = configureStore({
        reducer: { session: sessionSlice.reducer },
        preloadedState: {
            session: {
            accessToken: 'old-access',
            refreshToken: 'old-refresh',
            activeOrgId: 'org-1',
            memberships: [],
            status: 'authenticated' as const,
            },
        },
        });

        const client = createApiClient({
        baseUrl: API_BASE,
        getAccessToken: () => store.getState().session.accessToken,
        onUnauthorized: createRefreshCoordinator({
            baseUrl: API_BASE,
            getAccessToken: () => store.getState().session.accessToken,
            getRefreshToken: () => store.getState().session.refreshToken,
            onTokensRefreshed: (t) => store.dispatch(tokensRefreshed(t)),
            onSessionExpired: () => store.dispatch(sessionCleared()),
        }),
        });

        const [r1, r2] = await Promise.all([
        client.request(probeEndpoint, { params: { orgId: 'org-1' } }),
        client.request(probeEndpoint, { params: { orgId: 'org-1' } }),
        ]);

        expect(r1).toEqual({ ok: true });
        expect(r2).toEqual({ ok: true });
        expect(refreshCalls).toBe(1);
        expect(probeCalls).toBe(4);
        expect(store.getState().session.accessToken).toBe('new-access');
    });
    it('keeps the session when refresh hits a network error', async () => {
        server.use(
            http.post(`${API_BASE}${apiContract.auth.refresh.path}`, () => HttpResponse.error()),
        );
        let expired = false;
        const hook = createRefreshCoordinator({
            baseUrl: API_BASE,
            getAccessToken: () => 'old',
            getRefreshToken: () => 'refresh',
            onTokensRefreshed: () => {},
            onSessionExpired: () => { expired = true; },
        });

        const result = await hook({
            endpoint: probeEndpoint,
            url: `${API_BASE}/probe`,
            request: { headers: { Authorization: 'Bearer old' } },
        });

        expect(result).toBeNull();
        expect(expired).toBe(false);
    });
});
