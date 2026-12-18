import { Module } from '@nestjs/common';
import { PrismaRoleProvisioningAdapter } from './infrastructure/persistence/prisma-role-provisioning.adapter.js';
import { ROLE_PROVISIONING_PORT } from './domain/ports/role-provisioning.port.js';

@Module({
  providers: [
    PrismaRoleProvisioningAdapter,
    {
      provide: ROLE_PROVISIONING_PORT,
      useClass: PrismaRoleProvisioningAdapter,
    },
  ],
  exports: [ROLE_PROVISIONING_PORT],
})
export class AuthRbacModule {}
