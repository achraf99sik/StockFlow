import { API_PREFIX } from '@stockflow/contracts';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { server } from '../../test/setup.js';
import { createApiClient } from './client.js';
import { ApiClientError, ResponseValidationError } from './errors.js';

const BASE_ORIGIN = 'http://localhost:3000';
const API_BASE = `${BASE_ORIGIN}${API_PREFIX}`;

const listMovementsEndpoint = {
  method: 'GET',
  path: '/organizations/:orgId/movements',
  requiresAuth: true,
  successStatus: 200,
  contentType: 'application/json' as const,
  request: {
    params: z.object({ orgId: z.string() }),
    query: z.object({
      page: z.number().optional(),
      tags: z.array(z.string()).optional(),
    }),
  },
  response: z.object({ items: z.array(z.string()) }).strict(),
  buildPath: (params?: Record<string, string | number>) =>
    `/organizations/${String(params?.orgId ?? '')}/movements`,
};

const deleteSessionEndpoint = {
  method: 'DELETE',
  path: '/auth/sessions/:id',
  requiresAuth: true,
  successStatus: 204,
  contentType: 'application/json' as const,
  request: { params: z.object({ id: z.string() }) },
  response: z.undefined(),
  buildPath: (params?: Record<string, string | number>) =>
    `/auth/sessions/${String(params?.id ?? '')}`,
};


const exportCsvEndpoint = {
  method: 'GET',
  path: '/reports/movements.csv',
  requiresAuth: true,
  successStatus: 200,
  contentType: 'text/csv' as const,
  request: {},
  response: z.string().min(1),
  buildPath: () => '/reports/movements.csv',
};

describe('shared/api client (MSW)', () => {
  it('builds API_PREFIX URL, sorted query params, and bearer header', async () => {
    let seenAuth: string | null = null;
    let seenUrl: URL | undefined;

    server.use(
      http.get(`${API_BASE}/organizations/:orgId/movements`, ({ request }) => {
        seenAuth = request.headers.get('authorization');
        seenUrl = new URL(request.url);
        return HttpResponse.json({ items: ['m-1'] }, { status: 200 });
      }),
    );

    const client = createApiClient({
      baseUrl: API_BASE,
      getAccessToken: () => 'tok-123',
    });

    const data = await client.request(listMovementsEndpoint, {
      params: { orgId: 'org-9' },
      query: { tags: ['in', 'out'], page: 2 },
    });

    expect(data).toEqual({ items: ['m-1'] });
    expect(seenAuth).toBe('Bearer tok-123');
    expect(seenUrl).toBeDefined();
    expect(seenUrl!.pathname).toBe(`${API_PREFIX}/organizations/org-9/movements`);
    expect(seenUrl!.search).toBe('?page=2&tags=in&tags=out');
  });

  it('parses ApiErrorSchema responses into ApiClientError', async () => {
    server.use(
      http.get(`${API_BASE}/organizations/:orgId/movements`, () =>
        HttpResponse.json(
          {
            statusCode: 409,
            error: 'Conflict',
            code: 'AUTH_EMAIL_ALREADY_EXISTS',
            message: 'Email already in use',
            requestId: 'req-409',
            path: `${API_PREFIX}/organizations/org-1/movements`,
          },
          { status: 409 },
        ),
      ),
    );

    const client = createApiClient({
      baseUrl: API_BASE,
      getAccessToken: () => null,
    });

    await expect(
      client.request(listMovementsEndpoint, { params: { orgId: 'org-1' } }),
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 409,
      code: 'AUTH_EMAIL_ALREADY_EXISTS',
      requestId: 'req-409',
    } satisfies Partial<ApiClientError>);
  });

  it('returns status 0 ApiClientError on network errors', async () => {
    server.use(
      http.get(`${API_BASE}/organizations/:orgId/movements`, () =>
        HttpResponse.error(),
      ),
    );

    const client = createApiClient({
      baseUrl: API_BASE,
      getAccessToken: () => null,
    });

    await expect(
      client.request(listMovementsEndpoint, { params: { orgId: 'org-1' } }),
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 0,
      code: 'NETWORK_ERROR',
      isNetworkError: true,
    });
  });

  it('parses 204 responses through endpoint.response.parse and fails on unexpected empty JSON bodies', async () => {
    server.use(
      http.delete(`${API_BASE}/auth/sessions/:id`, () => new HttpResponse(null, { status: 204 })),
      http.get(`${API_BASE}/organizations/:orgId/movements`, () => new HttpResponse(null, { status: 204 })),
    );

    const client = createApiClient({
      baseUrl: API_BASE,
      getAccessToken: () => null,
    });

    await expect(
      client.request(deleteSessionEndpoint, { params: { id: 's-1' } }),
    ).resolves.toBeUndefined();

    await expect(
      client.request(listMovementsEndpoint, { params: { orgId: 'org-1' } }),
    ).rejects.toBeInstanceOf(ResponseValidationError);
  });

  it('validates text/csv responses and reports strict schema mismatches with endpoint path', async () => {
    server.use(
      http.get(`${API_BASE}/reports/movements.csv`, () =>
        new HttpResponse('id,qty\n1,5\n', {
          status: 200,
          headers: { 'content-type': 'text/csv; charset=utf-8' },
        }),
      ),
      http.get(`${API_BASE}/organizations/:orgId/movements`, () =>
        HttpResponse.json({ items: [], unexpected: true }, { status: 200 }),
      ),
    );

    const client = createApiClient({
      baseUrl: API_BASE,
      getAccessToken: () => null,
    });

    await expect(client.request(exportCsvEndpoint)).resolves.toBe('id,qty\n1,5\n');

    await expect(
      client.request(listMovementsEndpoint, { params: { orgId: 'org-1' } }),
    ).rejects.toMatchObject({
      name: 'ResponseValidationError',
      endpointPath: '/organizations/:orgId/movements',
    });
  });
});
