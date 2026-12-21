import { Inject, Injectable } from '@nestjs/common';
import { EmailAlreadyExistsError } from '@auth-rbac/domain/errors/email-already-exists.error.js';
import {
  AUTH_RBAC_REPOSITORY_PORT,
  type AuthRbacRepositoryPort,
  type AuthUserRecord,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import {
  PASSWORD_HASHER_PORT,
  type PasswordHasherPort,
} from '@auth-rbac/domain/ports/password-hasher.port.js';
import {
  VERIFICATION_DISPATCH_PORT,
  type VerificationDispatchPort,
} from '@auth-rbac/domain/ports/verification-dispatch.port.js';
import { EmailAddress } from '@auth-rbac/domain/value-objects/email-address.vo.js';
import { PasswordHash } from '@auth-rbac/domain/value-objects/password-hash.vo.js';

export interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

@Injectable()
export class RegisterUseCase {
  constructor(
    @Inject(AUTH_RBAC_REPOSITORY_PORT)
    private readonly authRepository: AuthRbacRepositoryPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(VERIFICATION_DISPATCH_PORT)
    private readonly verificationDispatch: VerificationDispatchPort,
  ) {}

  async execute(input: RegisterInput): Promise<AuthUserRecord> {
    const email = EmailAddress.create(input.email);

    if (await this.authRepository.existsUserByEmail(email.value)) {
      throw new EmailAlreadyExistsError(email.value);
    }

    const rawHash = await this.passwordHasher.hash(input.password);
    const passwordHash = PasswordHash.fromHash(rawHash);

    const user = await this.authRepository.createUser({
      email: email.value,
      passwordHash: passwordHash.value,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
    });

    await this.verificationDispatch.sendEmailVerification(user.id, user.email);
    return user;
  }
}