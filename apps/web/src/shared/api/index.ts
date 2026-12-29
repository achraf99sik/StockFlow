import { API_PREFIX } from '@stockflow/contracts';
import { createApiClient, type ApiClientConfig } from './client.js';

function resolveApiBaseUrl(): string {
  const rawBase = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const prefix = API_PREFIX.startsWith('/') ? API_PREFIX : `/${API_PREFIX}`;
  const normalizedPrefix = prefix.replace(/\/+$/, '');

  if (!rawBase) {
    return normalizedPrefix;
  }

  if (rawBase.endsWith(normalizedPrefix)) {
    return rawBase;
  }

  return `${rawBase}${normalizedPrefix}`;
}

export const api = createApiClient({
  baseUrl: resolveApiBaseUrl(),
  getAccessToken: () => null,
});

export function configureApiClient(
  options: Pick<ApiClientConfig, 'getAccessToken' | 'onUnauthorized'> &
    Partial<Pick<ApiClientConfig, 'baseUrl' | 'fetchImpl'>>,
): void {
  api.configure(options);
}

export {
  createApiClient,
  type ApiClientConfig,
  type OnUnauthorizedHook,
} from './client.js';
