import { InvalidCredentialsError } from '@auth-rbac/domain/errors/invalid-credentials.error.js';
import type {
  AuthRbacRepositoryPort,
  RefreshSessionRecord,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import type {
  AuthTokenServicePort,
  RefreshTokenPayload,
} from '@auth-rbac/domain/ports/auth-token-service.port.js';
import type { PasswordHasherPort } from '@auth-rbac/domain/ports/password-hasher.port.js';

export interface VerifiedRefreshSession {
  payload: RefreshTokenPayload;
  session: RefreshSessionRecord;
}

export interface RefreshSessionVerifierDependencies {
  authRepository: Pick<AuthRbacRepositoryPort, 'findRefreshSessionById'>;
  passwordHasher: PasswordHasherPort;
  tokenService: AuthTokenServicePort;
}

export async function verifyRefreshSession(
  refreshToken: string,
  dependencies: RefreshSessionVerifierDependencies,
): Promise<VerifiedRefreshSession> {
  let payload: RefreshTokenPayload;
  try {
    payload = dependencies.tokenService.verifyRefreshToken(refreshToken);
  } catch {
    throw new InvalidCredentialsError();
  }

  const session = await dependencies.authRepository.findRefreshSessionById(
    payload.sid,
  );
  if (
    !session ||
    session.userId !== payload.sub ||
    session.organizationId !== payload.orgId ||
    session.revokedAt !== null ||
    session.replacedById !== null ||
    session.expiresAt <= new Date() ||
    !(await dependencies.passwordHasher.verify(refreshToken, session.tokenHash))
  ) {
    throw new InvalidCredentialsError();
  }

  return { payload, session };
}
