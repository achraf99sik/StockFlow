import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { AuthPermissionDeniedError } from '@auth-rbac/domain/errors/auth-domain.errors.js';
import { ValidationError } from '@shared/errors/domain-error.js';

export interface AssignRoleInput {
  organizationId: string;
  actorMemberId: string;
  memberId: string;
  roleId: string;
}

export interface SetRolePermissionsInput {
  organizationId: string;
  actorMemberId: string;
  roleId: string;
  permissionKeys: string[];
}

export interface SuspendMemberInput {
  organizationId: string;
  actorMemberId: string;
  memberId: string;
}

@Injectable()
export class ManageRolesAndPermissionsUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: Pick<
      AuthRbacRepositoryPort,
      | 'getMemberAuthorization'
      | 'assignRoleToMember'
      | 'setRolePermissions'
      | 'suspendMember'
    >,
  ) {}

  async assignRole(input: AssignRoleInput): Promise<void> {
    await this.requirePermission(
      input.organizationId,
      input.actorMemberId,
      'roles.manage',
    );
    await this.authRepository.assignRoleToMember(
      input.organizationId,
      input.memberId,
      input.roleId,
    );
  }

  async setRolePermissions(input: SetRolePermissionsInput): Promise<void> {
    await this.requirePermission(
      input.organizationId,
      input.actorMemberId,
      'roles.manage',
    );
    await this.authRepository.setRolePermissions(
      input.organizationId,
      input.roleId,
      input.permissionKeys,
    );
  }

  async suspendMember(input: SuspendMemberInput): Promise<void> {
    if (input.actorMemberId === input.memberId) {
      throw new ValidationError(
        'AUTH_SELF_SUSPEND',
        'A member cannot suspend their own access.',
      );
    }
    await this.requirePermission(
      input.organizationId,
      input.actorMemberId,
      'members.manage',
    );
    await this.authRepository.suspendMember(
      input.organizationId,
      input.memberId,
    );
  }

  private async requirePermission(
    organizationId: string,
    memberId: string,
    permissionKey: string,
  ): Promise<void> {
    const actor = await this.authRepository.getMemberAuthorization(
      organizationId,
      memberId,
    );
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      !actor.permissions.includes(permissionKey)
    ) {
      throw new AuthPermissionDeniedError(permissionKey);
    }
  }
}
