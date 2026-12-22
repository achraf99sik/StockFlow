import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { ReportingPermissionDeniedError } from '@reporting-audit/domain/errors/reporting-audit-domain.errors.js';

export interface ReportingActorContext {
  organizationId: string;
  memberId: string;
}

@Injectable()
export class ReportingAuthorizer {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      'getMemberAuthorization'
    >,
  ) {}

  async requirePermission(
    context: ReportingActorContext,
    permissionKey:
      | 'reports.read'
      | 'reports.export'
      | 'audit.read',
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
      throw new ReportingPermissionDeniedError(permissionKey);
    }
  }
}
