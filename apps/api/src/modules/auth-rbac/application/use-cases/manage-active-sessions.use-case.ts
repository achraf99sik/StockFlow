import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type ActiveRefreshSessionRecord,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';

@Injectable()
export class ManageActiveSessionsUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'listActiveRefreshSessions' | 'revokeRefreshSession'
    >,
  ) {}

  async list(userId: string): Promise<ActiveRefreshSessionRecord[]> {
    return this.authRepository.listActiveRefreshSessions(userId);
  }

  async revoke(userId: string, sessionId: string): Promise<void> {
    await this.authRepository.revokeRefreshSession(sessionId, userId);
  }
}
