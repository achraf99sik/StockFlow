import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import type { AppStore } from '../app/store.js';
import { LiquidBackdrop } from '../shared/ui/LiquidBackdrop.js';

interface RouterContext {
  queryClient: QueryClient;
  store: AppStore;
}

function RootLayout() {
  return (
    <>
      <LiquidBackdrop />
      <div className="relative z-10">
        <Outlet />
      </div>
    </>
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
});
