import type { InferSchema, OrganizationMembershipSchema } from '@stockflow/contracts';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type SessionMembership = InferSchema<typeof OrganizationMembershipSchema>;

export interface SessionState {
  accessToken: string | null;
  refreshToken: string | null;
  activeOrgId: string | null;
  memberships: SessionMembership[];
  status: 'anonymous' | 'authenticated' | 'expired';
}

const initialState: SessionState = {
  accessToken: null,
  refreshToken: null,
  activeOrgId: null,
  memberships: [],
  status: 'anonymous',
};

export interface TokensUpdatedPayload {
  accessToken: string;
  refreshToken?: string;
}

export interface SessionStartedPayload extends TokensUpdatedPayload {
  memberships: SessionMembership[];
}

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    sessionStarted(state, action: PayloadAction<SessionStartedPayload>) {
      state.accessToken = action.payload.accessToken;
      if (action.payload.refreshToken !== undefined) {
        state.refreshToken = action.payload.refreshToken;
      }
      state.memberships = action.payload.memberships;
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
      state.memberships = [];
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

export const selectActiveOrgId = (state: { session: SessionState }): string | null =>
  state.session.activeOrgId;

export const selectActiveMembership = (state: {
  session: SessionState;
}): SessionMembership | undefined => {
  const { activeOrgId, memberships } = state.session;
  if (!activeOrgId) {
    return undefined;
  }
  return memberships.find((membership) => membership.organizationId === activeOrgId);
};
