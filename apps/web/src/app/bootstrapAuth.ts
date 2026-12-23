// apps/web/src/app/bootstrapAuth.ts
import { API_PREFIX } from '@stockflow/contracts';
import { configureApiClient } from '@shared/api/index.js';
import {
  createRefreshCoordinator,
} from '@auth/index.js';
import {
  selectAccessToken,
  selectRefreshToken,
  sessionCleared,
  tokensRefreshed,
} from '@auth/model/session.slice.js';
import type { AppStore } from './store.js';

function resolveApiBaseUrl(): string {
  const rawBase = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const prefix = API_PREFIX.startsWith('/') ? API_PREFIX : `/${API_PREFIX}`;
  const normalizedPrefix = prefix.replace(/\/+$/, '');
  if (!rawBase) return normalizedPrefix;
  return rawBase.endsWith(normalizedPrefix) ? rawBase : `${rawBase}${normalizedPrefix}`;
}

export function bootstrapAuthClient(store: AppStore): void {
  const baseUrl = resolveApiBaseUrl();

  configureApiClient({
    baseUrl,
    getAccessToken: () => selectAccessToken(store.getState()),
    onUnauthorized: createRefreshCoordinator({
      baseUrl,
      getAccessToken: () => selectAccessToken(store.getState()),
      getRefreshToken: () => selectRefreshToken(store.getState()),
      onTokensRefreshed: (tokens) => {
        store.dispatch(tokensRefreshed(tokens));
      },
      onSessionExpired: () => {
        store.dispatch(sessionCleared());
      },
    }),
  });
}
