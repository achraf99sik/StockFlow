import {
  apiContract,
  type ApiBodyOf,
  type ApiResponseOf,
} from '@stockflow/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { api } from '@shared/api/index.js';
import {
  activeOrgSet,
  sessionCleared,
  sessionStarted,
  type SessionState,
} from '../model/session.slice.js';

export type LoginBody = ApiBodyOf<typeof apiContract.auth.login>;
export type RegisterBody = ApiBodyOf<typeof apiContract.auth.register>;
export type LoginResult = ApiResponseOf<typeof apiContract.auth.login>;

export function useLoginMutation() {
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: (body: LoginBody) => api.request(apiContract.auth.login, { body }),
    onSuccess: (data) => {
      dispatch(
        sessionStarted({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          memberships: data.memberships,
        }),
      );
      dispatch(activeOrgSet(data.organizationId ?? null));
    },
  });
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: (body: RegisterBody) => api.request(apiContract.auth.register, { body }),
  });
}

export function useSignOut(): () => void {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const refreshToken = useSelector(
    (state: { session: SessionState }) => state.session.refreshToken,
  );

  return () => {
    dispatch(sessionCleared());
    queryClient.clear();

    if (refreshToken) {
      void api
        .request(apiContract.auth.logout, { body: { refreshToken } })
        .catch(() => undefined);
    }
  };
}
