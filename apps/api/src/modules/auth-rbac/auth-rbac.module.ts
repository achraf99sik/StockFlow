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
import { JwtModule } from '@nestjs/jwt';
import { AUTH_TOKEN_SERVICE_PORT } from './domain/ports/auth-token-service.port.js';
import { AuthTokenService } from './infrastructure/security/auth-token.service.js';
import { LogInUseCase } from './application/use-cases/log-in.use-case.js';
import { RefreshSessionUseCase } from './application/use-cases/refresh-session.use-case.js';
import { LogOutUseCase } from './application/use-cases/log-out.use-case.js';
import { ManageActiveSessionsUseCase } from './application/use-cases/manage-active-sessions.use-case.js';
import { AcceptInvitationUseCase } from './application/use-cases/accept-invitation.use-case.js';
import { ManageRolesAndPermissionsUseCase } from './application/use-cases/manage-roles-and-permissions.use-case.js';
import { RequestPasswordResetUseCase } from './application/use-cases/request-password-reset.use-case.js';
import { ResetPasswordUseCase } from './application/use-cases/reset-password.use-case.js';

const portBindings: Provider[] = [
  { provide: ROLE_PROVISIONING_PORT, useClass: PrismaRoleProvisioningAdapter },
  { provide: AUTH_RBAC_REPOSITORY_PORT, useClass: PrismaAuthRbacRepository },
  {
    provide: VERIFICATION_DISPATCH_PORT,
    useClass: NoopVerificationDispatchAdapter,
  },
  { provide: PASSWORD_HASHER_PORT, useClass: Argon2PasswordHasher },
  { provide: AUTH_TOKEN_SERVICE_PORT, useClass: AuthTokenService },
];

const useCases: Provider[] = [
  RegisterUseCase,
  LogInUseCase,
  RefreshSessionUseCase,
  LogOutUseCase,
  ManageActiveSessionsUseCase,
  AcceptInvitationUseCase,
  ManageRolesAndPermissionsUseCase,
  RequestPasswordResetUseCase,
  ResetPasswordUseCase,
];

const authProviders: Provider[] = [JwtStrategy, JwtAuthGuard];

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({}),
  ],
  controllers: [AuthRbacController],
  providers: [...portBindings, ...useCases, ...authProviders],
  exports: [
    ROLE_PROVISIONING_PORT,
    AUTH_RBAC_REPOSITORY_PORT,
    AUTH_TOKEN_SERVICE_PORT,
    PASSWORD_HASHER_PORT,
    JwtAuthGuard,
    PassportModule,
  ],
})
export class AuthRbacModule {}
