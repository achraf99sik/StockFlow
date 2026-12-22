import { configureStore, createSlice } from '@reduxjs/toolkit';

// Placeholder: move to features/auth/model when you build login
const sessionSlice = createSlice({
  name: 'session',
  initialState: { accessToken: null as string | null },
  reducers: {},
});

export const store = configureStore({
  reducer: { session: sessionSlice.reducer },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
