import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import '@fontsource-variable/manrope';
import '@fontsource-variable/playfair-display';
import './styles.css';
import { bootstrapAuthClient } from './app/bootstrapAuth';
import { queryClient } from './app/queryClient';
import { router } from './app/router';
import { store } from './app/store';

bootstrapAuthClient(store);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </Provider>
  </StrictMode>,
);
