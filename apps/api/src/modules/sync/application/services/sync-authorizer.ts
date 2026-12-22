import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { SyncPermissionDeniedError } from '@sync/domain/errors/sync-domain.errors.js';

export interface SyncActorContext {
  organizationId: string;
  memberId: string;
}

@Injectable()
export class SyncAuthorizer {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'getMemberAuthorization'
    >,
  ) {}

  async requirePermission(
    context: SyncActorContext,
    permissionKey: 'sync.read' | 'sync.write',
  ): Promise<void> {
    const actor = await this.authRepository.getMemberAuthorization(
      context.organizationId,
      context.memberId,
    );
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      !actor.permissions.includes(permissionKey)
    ) {
      throw new SyncPermissionDeniedError(permissionKey);
    }
  }
}
