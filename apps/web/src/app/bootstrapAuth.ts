// apps/web/src/app/bootstrapAuth.ts
import { configureApiClient } from '@shared/api/index.js';
import { resolveApiBaseUrl } from '@shared/api/baseUrl.js';
import { createRefreshCoordinator } from '@auth/api/refresh-coordinator.js';
import {
  selectAccessToken,
  selectRefreshToken,
  sessionCleared,
  tokensRefreshed,
} from '@auth/model/session.slice.js';
import type { AppStore } from './store.js';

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
