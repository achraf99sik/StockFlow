import {
  apiContract,
  type ApiBodyOf,
  type ApiResponseOf,
} from '@stockflow/contracts';
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { api } from '@shared/api/index.js';
import {
  activeOrgSet,
  sessionCleared,
  sessionStarted,
  type SessionState,
} from '../model/session.slice.js';

type LoginBody = ApiBodyOf<typeof apiContract.auth.login>;
export type RegisterBody = ApiBodyOf<typeof apiContract.auth.register>;
export type LoginResult = ApiResponseOf<typeof apiContract.auth.login>;
export type ActiveSession = ApiResponseOf<
  typeof apiContract.auth.listSessions
>[number];
export type OrganizationMemberSummary = ApiResponseOf<
  typeof apiContract.auth.listMembers
>[number];
export type OrganizationRoleSummary = ApiResponseOf<
  typeof apiContract.auth.listRoles
>[number];
type RequestPasswordResetBody = ApiBodyOf<
  typeof apiContract.auth.requestPasswordReset
>;
type ResetPasswordBody = ApiBodyOf<
  typeof apiContract.auth.resetPassword
>;
type AcceptInvitationBody = ApiBodyOf<
  typeof apiContract.auth.acceptInvitation
>;

const authKeys = {
  all: ['auth'] as const,
  sessions: () => [...authKeys.all, 'sessions'] as const,
  members: () => [...authKeys.all, 'members'] as const,
  roles: () => [...authKeys.all, 'roles'] as const,
};

export const activeSessionsQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.sessions(),
    queryFn: ({ signal }) =>
      api.request(apiContract.auth.listSessions, { signal }),
  });

export const organizationMembersQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.members(),
    queryFn: ({ signal }) =>
      api.request(apiContract.auth.listMembers, { signal }),
  });

export const organizationRolesQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.roles(),
    queryFn: ({ signal }) =>
      api.request(apiContract.auth.listRoles, { signal }),
  });

export function useOrganizationMembersQuery(options?: { enabled?: boolean }) {
  return useQuery({
    ...organizationMembersQueryOptions(),
    enabled: options?.enabled,
  });
}

export function useOrganizationRolesQuery(options?: { enabled?: boolean }) {
  return useQuery({
    ...organizationRolesQueryOptions(),
    enabled: options?.enabled,
  });
}

export function useLoginMutation() {
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: (body: LoginBody) =>
      api.request(apiContract.auth.login, { body }),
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
    mutationFn: (body: RegisterBody) =>
      api.request(apiContract.auth.register, { body }),
  });
}

export function useRequestPasswordResetMutation() {
  return useMutation({
    mutationFn: (body: RequestPasswordResetBody) =>
      api.request(apiContract.auth.requestPasswordReset, { body }),
  });
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: (body: ResetPasswordBody) =>
      api.request(apiContract.auth.resetPassword, { body }),
  });
}

export function useAcceptInvitationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: AcceptInvitationBody) =>
      api.request(apiContract.auth.acceptInvitation, { body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['organizations'] });
    },
  });
}

export function useAssignRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ memberId, roleId }: { memberId: string; roleId: string }) =>
      api.request(apiContract.auth.assignRole, {
        params: { memberId },
        body: { roleId },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.members() });
    },
  });
}

export function useSetRolePermissionsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      roleId,
      permissionKeys,
    }: {
      roleId: string;
      permissionKeys: string[];
    }) =>
      api.request(apiContract.auth.setRolePermissions, {
        params: { roleId },
        body: { permissionKeys },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.roles() });
    },
  });
}

export function useSuspendMemberMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (memberId: string) =>
      api.request(apiContract.auth.suspendMember, {
        params: { memberId },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.members() });
    },
  });
}

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) =>
      api.request(apiContract.auth.revokeSession, {
        params: { sessionId },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.sessions() });
    },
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
