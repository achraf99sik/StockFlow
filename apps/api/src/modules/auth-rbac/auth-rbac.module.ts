import { Module, type Provider } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { PrismaRoleProvisioningAdapter } from './infrastructure/persistence/prisma-role-provisioning.adapter.js';
import { ROLE_PROVISIONING_PORT } from './domain/ports/role-provisioning.port.js';
import { JwtAuthGuard } from './infrastructure/auth/jwt-auth.guard.js';
import { JwtStrategy } from './infrastructure/auth/jwt.strategy.js';
import { AUTH_RBAC_REPOSITORY_PORT } from './domain/ports/auth-rbac.repository.port.js';
import { PrismaAuthRbacRepository } from './infrastructure/persistence/prisma-auth-rbac.repository.js';
import { PASSWORD_HASHER_PORT } from './domain/ports/password-hasher.port.js';
import { Argon2PasswordHasher } from './infrastructure/security/argon2-password.hasher.js';
import { AuthRbacController } from './presentation/auth-rbac.controller.js';
import { NoopVerificationDispatchAdapter } from './infrastructure/notifications/noop-verification-dispatch.adapter.js';
import { VERIFICATION_DISPATCH_PORT } from './domain/ports/verification-dispatch.port.js';
import { RegisterUseCase } from './application/use-cases/register.use-case.js';

const portBindings: Provider[] = [
  { provide: ROLE_PROVISIONING_PORT, useClass: PrismaRoleProvisioningAdapter },
  { provide: AUTH_RBAC_REPOSITORY_PORT, useClass: PrismaAuthRbacRepository },
  { provide: VERIFICATION_DISPATCH_PORT, useClass: NoopVerificationDispatchAdapter },
  { provide: PASSWORD_HASHER_PORT, useClass: Argon2PasswordHasher },
];

const useCases: Provider[] = [RegisterUseCase];

const authProviders: Provider[] = [JwtStrategy, JwtAuthGuard];

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
  controllers: [AuthRbacController],
  providers: [...portBindings, ...useCases, ...authProviders],
  exports: [ROLE_PROVISIONING_PORT, JwtAuthGuard, PassportModule],
})
export class AuthRbacModule {}
