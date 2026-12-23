import { API_PREFIX, apiContract } from '@stockflow/contracts';
import type { OnUnauthorizedHook } from '@shared/api/index.js';

const AUTH_NO_REFRESH_PATHS = new Set<string>([
  apiContract.auth.login.path,
  apiContract.auth.register.path,
  apiContract.auth.refresh.path,
  apiContract.auth.logout.path,
  apiContract.auth.requestPasswordReset.path,
  apiContract.auth.resetPassword.path,
]);

export interface RefreshCoordinatorDeps {
  baseUrl: string;
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  onTokensRefreshed: (tokens: { accessToken: string; refreshToken?: string }) => void;
  onSessionExpired: () => void;
  fetchImpl?: typeof fetch;
}

function resolveRefreshUrl(baseUrl: string): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const prefix = API_PREFIX.startsWith('/') ? API_PREFIX : `/${API_PREFIX}`;
  const normalizedPrefix = prefix.replace(/\/+$/, '');
  const path = apiContract.auth.refresh.path.startsWith('/')
    ? apiContract.auth.refresh.path
    : `/${apiContract.auth.refresh.path}`;

  if (normalizedBase.endsWith(normalizedPrefix)) {
    return `${normalizedBase}${path}`;
  }
  return `${normalizedBase}${normalizedPrefix}${path}`;
}

export function createRefreshCoordinator(
  deps: RefreshCoordinatorDeps,
): OnUnauthorizedHook {
  let inflightRefresh: Promise<string | null> | null = null;
  const retriedRequests = new WeakSet<RequestInit>();

  async function runSingleFlightRefresh(tokenUsedOnFailedReq: string | null): Promise<string | null> {
    // Another request already rotated the token while we were waiting.
    const currentToken = deps.getAccessToken();
    if (currentToken && currentToken !== tokenUsedOnFailedReq) {
      return currentToken;
    }

    if (inflightRefresh) {
      return inflightRefresh;
    }

    const refreshToken = deps.getRefreshToken();
    if (!refreshToken) {
      deps.onSessionExpired();
      return null;
    }

    inflightRefresh = (async () => {
      try {
        const fetchImpl = deps.fetchImpl ?? fetch;
        const response = await fetchImpl(resolveRefreshUrl(deps.baseUrl), {
          method: apiContract.auth.refresh.method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                deps.onSessionExpired();
            }
            return null;
        }

        const raw: unknown = await response.json();
        const parsed = apiContract.auth.refresh.response.safeParse(raw);
        if (!parsed.success) {
          return null;
        }

        const data = parsed.data as {
          accessToken?: string;
          refreshToken?: string;
        };

        if (!data.accessToken) {
          return null;
        }

        deps.onTokensRefreshed({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });

        return data.accessToken;
      } catch {
        return null;
      } finally {
        inflightRefresh = null;
      }
    })();

    return inflightRefresh;
  }

  return async ({ endpoint, request, url }) => {
    if (AUTH_NO_REFRESH_PATHS.has(endpoint.path)) {
      return null;
    }

    if (retriedRequests.has(request)) {
      return null;
    }
    retriedRequests.add(request);

    const headers = new Headers(request.headers);
    const authHeader = headers.get('Authorization');
    const tokenUsedOnFailedReq = authHeader?.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length)
      : null;

    const nextToken = await runSingleFlightRefresh(tokenUsedOnFailedReq);
    if (!nextToken) {
      return null;
    }

    headers.set('Authorization', `Bearer ${nextToken}`);

    const fetchImpl = deps.fetchImpl ?? fetch;
    return fetchImpl(url, {
      ...request,
      headers,
    });
  };
}
