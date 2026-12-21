import { Injectable } from '@nestjs/common';
import { Organization } from '@organization/domain/entities/organization.entity.js';
import { OrganizationRepositoryPort } from '@organization/domain/ports/organization.repository.port.js';
import { PrismaService } from '@prisma/prisma.service.js';
import { PrismaOrganizationMapper } from './prisma-organization.mapper.js';

@Injectable()
export class PrismaOrganizationRepository implements OrganizationRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Organization | null> {
    const row = await this.prisma.organization.findFirst({
      where: { id, deletedAt: null },
    });
    return row ? PrismaOrganizationMapper.toDomain(row) : null;
  }

  async findBySlug(slug: string): Promise<Organization | null> {
    const row = await this.prisma.organization.findFirst({
      where: { slug: slug.trim().toLowerCase(), deletedAt: null },
    });
    return row ? PrismaOrganizationMapper.toDomain(row) : null;
  }

  async findAllByMemberUserId(userId: string): Promise<Organization[]> {
    const rows = await this.prisma.organization.findMany({
      where: {
        deletedAt: null,
        members: {
          some: {
            userId,
            status: 'ACTIVE',
            deletedAt: null,
          },
        },
      },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => PrismaOrganizationMapper.toDomain(row));
  }

  async create(organization: Organization): Promise<Organization> {
    const created = await this.prisma.organization.create({
      data: PrismaOrganizationMapper.toCreateInput(organization),
    });
    return PrismaOrganizationMapper.toDomain(created);
  }

  async update(organization: Organization): Promise<Organization> {
    const updated = await this.prisma.organization.update({
      where: { id: organization.id },
      data: PrismaOrganizationMapper.toUpdateInput(organization),
    });
    return PrismaOrganizationMapper.toDomain(updated);
  }

  async claimNextChangeSequence(organizationId: string): Promise<bigint> {
    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        nextChangeSequence: { increment: 1n },
      },
      select: {
        nextChangeSequence: true,
      },
    });
    return updated.nextChangeSequence;
  }
}
