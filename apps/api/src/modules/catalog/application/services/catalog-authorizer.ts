import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { CatalogPermissionDeniedError } from '@catalog/domain/errors/catalog-domain.errors.js';

export interface CatalogActorContext {
  organizationId: string;
  memberId: string;
}

@Injectable()
export class CatalogAuthorizer {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'getMemberAuthorization'
    >,
  ) {}

  async requirePermission(
    context: CatalogActorContext,
    permissionKey: 'catalog.read' | 'catalog.write',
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
      throw new CatalogPermissionDeniedError(permissionKey);
    }
  }
}
