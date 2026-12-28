import { configureStore } from '@reduxjs/toolkit';
import { sessionSlice } from '@auth/model/session.slice.js';
import {
  loadPersistedSession,
  persistSession,
} from '@auth/model/session.storage.js';

const persistedSession = loadPersistedSession();

export const store = configureStore({
  reducer: {
    session: sessionSlice.reducer,
  },
  preloadedState: persistedSession ? { session: persistedSession } : undefined,
});

store.subscribe(() => {
  persistSession(store.getState().session);
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type AppStore = typeof store;
