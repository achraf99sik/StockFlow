import { configureStore } from '@reduxjs/toolkit';
import { sessionSlice } from '@auth/model/session.slice.js';

export const store = configureStore({
  reducer: {
    session: sessionSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type AppStore = typeof store;
