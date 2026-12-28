import { apiContract, type ApiBodyOf } from '@stockflow/contracts';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { activeOrgSet, tokensRefreshed } from '@auth/index.js';
import { api } from '@shared/api/index.js';

export const organizationKeys = {
  all: ['organizations'] as const,
  list: () => [...organizationKeys.all, 'list'] as const,
};

export const organizationsQueryOptions = () =>
  queryOptions({
    queryKey: organizationKeys.list(),
    queryFn: ({ signal }) => api.request(apiContract.organizations.list, { signal }),
  });

export type CreateOrganizationBody = ApiBodyOf<typeof apiContract.organizations.create>;
export type SwitchOrganizationBody = ApiBodyOf<typeof apiContract.organizations.switch>;

export function useCreateOrganizationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateOrganizationBody) =>
      api.request(apiContract.organizations.create, { body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: organizationKeys.list() });
    },
  });
}

export function useSwitchOrganizationMutation() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: (body: SwitchOrganizationBody) =>
      api.request(apiContract.organizations.switch, { body }),
    onSuccess: async (data, variables) => {
      dispatch(
        tokensRefreshed({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        }),
      );
      dispatch(activeOrgSet(variables.organizationId));

      await queryClient.resetQueries({
        predicate: (query) => query.queryKey[0] !== organizationKeys.all[0],
      });
    },
  });
}
