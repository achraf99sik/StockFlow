export {
  createRefreshCoordinator,
  type RefreshCoordinatorDeps,
} from './api/refresh-coordinator.js';

export {
  activeOrgSet,
  selectAccessToken,
  selectActiveMembership,
  selectActiveOrgId,
  selectRefreshToken,
  sessionCleared,
  sessionSlice,
  sessionStarted,
  tokensRefreshed,
  type SessionMembership,
  type SessionStartedPayload,
  type SessionState,
  type TokensUpdatedPayload,
} from './model/session.slice.js';

export {
  activeSessionsQueryOptions,
  authKeys,
  useAcceptInvitationMutation,
  useAssignRoleMutation,
  useLoginMutation,
  useRegisterMutation,
  useRequestPasswordResetMutation,
  useResetPasswordMutation,
  useRevokeSessionMutation,
  useSetRolePermissionsMutation,
  useSignOut,
  useSuspendMemberMutation,
  type AcceptInvitationBody,
  type AcceptInvitationResult,
  type ActiveSession,
  type AssignRoleBody,
  type LoginBody,
  type LoginResult,
  type RegisterBody,
  type RequestPasswordResetBody,
  type ResetPasswordBody,
  type SetRolePermissionsBody,
} from './api/auth.queries.js';

export {
  LoginForm,
  type LoginFormProps,
} from './components/LoginForm.js';

export {
  RegisterForm,
  type RegisterFormProps,
} from './components/RegisterForm.js';

export { AccountSessions } from './components/AccountSessions.js';
export { AcceptInvitationForm } from './components/AcceptInvitationForm.js';
export { ForgotPasswordForm } from './components/ForgotPasswordForm.js';
export { ResetPasswordForm } from './components/ResetPasswordForm.js';

export { SignOutButton } from './components/SignOutButton.js';

export {
  ResetPasswordFormSchema,
  formatAuthDateTime,
  formatAuthFieldError,
  type ResetPasswordFormValues,
} from './model/auth.forms.js';

export {
  clearExpiredSessionIfNeeded,
  hasPermission,
  redirectIfAuthenticated,
  requireActiveOrganization,
  requireAuthenticated,
  requirePermission,
} from './model/guards.js';

export { useHasPermission } from './model/usePermission.js';
