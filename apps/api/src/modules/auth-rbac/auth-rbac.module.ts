import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { PrismaRoleProvisioningAdapter } from './infrastructure/persistence/prisma-role-provisioning.adapter.js';
import { ROLE_PROVISIONING_PORT } from './domain/ports/role-provisioning.port.js';
import { JwtAuthGuard } from './infrastructure/auth/jwt-auth.guard.js';
import { JwtStrategy } from './infrastructure/auth/jwt.strategy.js';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
  providers: [
    PrismaRoleProvisioningAdapter,
    {
      provide: ROLE_PROVISIONING_PORT,
      useClass: PrismaRoleProvisioningAdapter,
    },
    JwtStrategy, JwtAuthGuard
  ],
  exports: [ROLE_PROVISIONING_PORT, JwtAuthGuard, PassportModule],
})
export class AuthRbacModule {}
