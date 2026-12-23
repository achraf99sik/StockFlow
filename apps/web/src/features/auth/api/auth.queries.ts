import { apiContract, type ApiBodyOf } from '@stockflow/contracts';
import { useMutation } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { api } from '@shared/api/index.js';
import { activeOrgSet, sessionStarted } from '../model/session.slice.js';

export type LoginBody = ApiBodyOf<typeof apiContract.auth.login>;
export type RegisterBody = ApiBodyOf<typeof apiContract.auth.register>;

export function useLoginMutation() {
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: (body: LoginBody) => api.request(apiContract.auth.login, { body }),
    onSuccess: (data) => {
      dispatch(
        sessionStarted({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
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