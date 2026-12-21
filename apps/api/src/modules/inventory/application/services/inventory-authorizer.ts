import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { InventoryPermissionDeniedError } from '@inventory/domain/errors/inventory-domain.errors.js';

export interface InventoryActorContext {
  organizationId: string;
  memberId: string;
}

@Injectable()
export class InventoryAuthorizer {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'getMemberAuthorization'
    >,
  ) {}

  async requirePermission(
    context: InventoryActorContext,
    permissionKey: 'inventory.read' | 'inventory.write' | 'inventory.reverse',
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
      throw new InventoryPermissionDeniedError(permissionKey);
    }
  }
}
