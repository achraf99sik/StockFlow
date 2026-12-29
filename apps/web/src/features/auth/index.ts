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
  useLoginMutation,
  useRegisterMutation,
  useSignOut,
  type LoginBody,
  type LoginResult,
  type RegisterBody,
} from './api/auth.queries.js';

export {
  LoginForm,
  type LoginFormProps,
} from './components/LoginForm.js';

export {
  RegisterForm,
  type RegisterFormProps,
} from './components/RegisterForm.js';

export { SignOutButton } from './components/SignOutButton.js';

export {
  clearExpiredSessionIfNeeded,
  hasPermission,
  redirectIfAuthenticated,
  requireActiveOrganization,
  requireAuthenticated,
  requirePermission,
} from './model/guards.js';

export { useHasPermission } from './model/usePermission.js';
