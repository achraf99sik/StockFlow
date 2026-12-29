import { createApiClient, type ApiClientConfig } from './client.js';
import { resolveApiBaseUrl } from './baseUrl.js';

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
