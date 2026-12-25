import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import type { AppStore } from '../app/store.js';

export interface RouterContext {
  queryClient: QueryClient;
  store: AppStore;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
});
