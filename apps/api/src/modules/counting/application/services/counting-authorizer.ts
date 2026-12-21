import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { CountingPermissionDeniedError } from '@counting/domain/errors/counting-domain.errors.js';

export interface CountingActorContext {
  organizationId: string;
  memberId: string;
}

@Injectable()
export class CountingAuthorizer {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'getMemberAuthorization'
    >,
  ) {}

  async requirePermission(
    context: CountingActorContext,
    permissionKey:
      | 'counting.read'
      | 'counting.write'
      | 'counting.approve',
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
      throw new CountingPermissionDeniedError(permissionKey);
    }
  }
}
