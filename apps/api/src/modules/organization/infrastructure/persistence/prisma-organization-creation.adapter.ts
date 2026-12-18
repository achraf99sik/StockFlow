import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '@prisma/prisma.service.js';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import type { CreateOrganizationMemberInput } from '@organization/domain/ports/organization.member.repository.port.js';
import type { OrganizationCreationPort } from '@organization/domain/ports/organization-creation.port.js';
import {
  ROLE_PROVISIONING_PORT,
  type RoleProvisioningPort,
} from '@auth-rbac/domain/ports/role-provisioning.port.js';
import { PrismaOrganizationMapper } from './prisma-organization.mapper.js';

@Injectable()
export class PrismaOrganizationCreationAdapter
  implements OrganizationCreationPort
{
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ROLE_PROVISIONING_PORT)
    private readonly roleProvisioning: RoleProvisioningPort,
  ) {}

  async createWithInitialOwner(input: {
    organization: Organization;
    ownerMember: CreateOrganizationMemberInput;
  }): Promise<Organization> {
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const createdOrgRow = await tx.organization.create({
        data: PrismaOrganizationMapper.toCreateInput(input.organization),
      });

      const { ownerRoleId } = await this.roleProvisioning.provisionForOrganization(
        tx,
        createdOrgRow.id,
      );

      const memberId = input.ownerMember.id || randomUUID();

      await tx.organizationMember.create({
        data: {
          id: memberId,
          organizationId: createdOrgRow.id,
          userId: input.ownerMember.userId,
          status: 'ACTIVE',
          joinedAt: now,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        },
      });

      await tx.memberRole.create({
        data: {
          organizationId: createdOrgRow.id,
          memberId,
          roleId: ownerRoleId,
        },
      });

      return PrismaOrganizationMapper.toDomain(createdOrgRow);
    });
  }
}