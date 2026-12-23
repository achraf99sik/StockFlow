import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface SessionState {
  accessToken: string | null;
  refreshToken: string | null;
  activeOrgId: string | null;
  status: 'anonymous' | 'authenticated' | 'expired';
}

const initialState: SessionState = {
  accessToken: null,
  refreshToken: null,
  activeOrgId: null,
  status: 'anonymous',
};

export interface TokensUpdatedPayload {
  accessToken: string;
  refreshToken?: string;
}

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    sessionStarted(state, action: PayloadAction<TokensUpdatedPayload>) {
      state.accessToken = action.payload.accessToken;
      if (action.payload.refreshToken !== undefined) {
        state.refreshToken = action.payload.refreshToken;
      }
      state.status = 'authenticated';
    },
    tokensRefreshed(state, action: PayloadAction<TokensUpdatedPayload>) {
      state.accessToken = action.payload.accessToken;
      if (action.payload.refreshToken !== undefined) {
        state.refreshToken = action.payload.refreshToken;
      }
      state.status = 'authenticated';
    },
    activeOrgSet(state, action: PayloadAction<string | null>) {
      state.activeOrgId = action.payload;
    },
    sessionCleared(state) {
      state.accessToken = null;
      state.refreshToken = null;
      state.activeOrgId = null;
      state.status = 'expired';
    },
  },
});

export const {
  sessionStarted,
  tokensRefreshed,
  activeOrgSet,
  sessionCleared,
} = sessionSlice.actions;

export const selectAccessToken = (state: { session: SessionState }): string | null =>
  state.session.accessToken;

export const selectRefreshToken = (state: { session: SessionState }): string | null =>
  state.session.refreshToken;
