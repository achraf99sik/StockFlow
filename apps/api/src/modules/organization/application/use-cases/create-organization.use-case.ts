import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import {
  ORGANIZATION_REPOSITORY,
  type OrganizationRepositoryPort,
} from '@organization/domain/ports/organization.repository.port.js';
import {
  ORGANIZATION_CREATION_PORT,
  type OrganizationCreationPort,
} from '@organization/domain/ports/organization-creation.port.js';
import { OrganizationSlugAlreadyExistsError } from '@organization/domain/errors/organization-domain.errors.js';

export interface CreateOrganizationCommand {
  actorUserId: string;
  name: string;
  slug: string;
  timezone?: string;
  defaultCurrency?: string;
  allowNegativeStock?: boolean;
}

@Injectable()
export class CreateOrganizationUseCase {
  constructor(
    @Inject(ORGANIZATION_REPOSITORY)
    private readonly organizationRepository: OrganizationRepositoryPort,
    @Inject(ORGANIZATION_CREATION_PORT)
    private readonly organizationCreation: OrganizationCreationPort,
  ) {}

  async execute(command: CreateOrganizationCommand): Promise<Organization> {
    const normalizedSlug = command.slug.trim().toLowerCase();

    const existing = await this.organizationRepository.findBySlug(normalizedSlug);
    if (existing) {
      throw new OrganizationSlugAlreadyExistsError(normalizedSlug);
    }

    const organization = Organization.create({
      id: randomUUID(),
      name: command.name,
      slug: normalizedSlug,
      timezone: command.timezone ?? 'Africa/Casablanca',
      defaultCurrency: command.defaultCurrency ?? 'MAD',
      allowNegativeStock: command.allowNegativeStock ?? false,
    });

    try {
      return await this.organizationCreation.createWithInitialOwner({
        organization,
        ownerMember: {
          id: randomUUID(),
          organizationId: organization.id,
          userId: command.actorUserId,
        },
      });
    } catch (error) {
      const e = error as { code?: string; meta?: { target?: unknown } };
      if (
        e.code === 'P2002' &&
        JSON.stringify(e.meta?.target ?? '').toLowerCase().includes('slug')
      ) {
        throw new OrganizationSlugAlreadyExistsError(normalizedSlug);
      }
      throw error;
    }
  }
}