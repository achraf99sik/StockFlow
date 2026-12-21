import { Module } from '@nestjs/common';
import { ORGANIZATION_REPOSITORY } from './domain/ports/organization.repository.port.js';
import { OrganizationController } from './presentation/organization.controller.js';
import { PrismaOrganizationRepository } from './infrastructure/persistence/prisma-organization.repository.js';
import { PrismaOrganizationCreationAdapter } from './infrastructure/persistence/prisma-organization-creation.adapter.js';
import { ORGANIZATION_CREATION_PORT } from './domain/ports/organization-creation.port.js';
import { CreateOrganizationUseCase } from './application/use-cases/create-organization.use-case.js';
import { AuthRbacModule } from '@auth-rbac/auth-rbac.module.js';
import { ListOrganizationsUseCase } from './application/use-cases/list-organizations.use-case.js';
import { ConfigureOrganizationUseCase } from './application/use-cases/configure-organization.use-case.js';
import { SwitchOrganizationUseCase } from './application/use-cases/switch-organization.use-case.js';
import { DeactivateOrganizationUseCase } from './application/use-cases/deactivate-organization.use-case.js';

@Module({
  controllers: [OrganizationController],
  imports: [AuthRbacModule],
  providers: [
    PrismaOrganizationRepository,
    {
      provide: ORGANIZATION_REPOSITORY,
      useClass: PrismaOrganizationRepository,
    },
    PrismaOrganizationCreationAdapter,
    {
      provide: ORGANIZATION_CREATION_PORT,
      useClass: PrismaOrganizationCreationAdapter,
    },
    CreateOrganizationUseCase,
    ListOrganizationsUseCase,
    ConfigureOrganizationUseCase,
    SwitchOrganizationUseCase,
    DeactivateOrganizationUseCase,
  ],
  exports: [ORGANIZATION_REPOSITORY],
})
export class OrganizationModule {}
