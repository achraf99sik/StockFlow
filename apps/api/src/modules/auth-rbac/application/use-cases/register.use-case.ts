import { Inject, Injectable } from '@nestjs/common';
import { EmailAlreadyExistsError } from '@auth-rbac/domain/errors/email-already-exists.error.js';
import { AuthValidationError } from '@auth-rbac/domain/errors/auth-domain.errors.js';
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
    const firstName = input.firstName.trim();
    const lastName = input.lastName.trim();
    if (!firstName) {
      throw new AuthValidationError(
        'AUTH_FIRST_NAME_REQUIRED',
        'First name is required.',
        { field: 'firstName' },
      );
    }
    if (!lastName) {
      throw new AuthValidationError(
        'AUTH_LAST_NAME_REQUIRED',
        'Last name is required.',
        { field: 'lastName' },
      );
    }
    if (firstName.length > 80 || lastName.length > 80) {
      throw new AuthValidationError(
        'AUTH_NAME_TOO_LONG',
        'First name and last name must be 80 characters or fewer.',
        { maxLength: 80 },
      );
    }
    if (input.password.length < 8 || input.password.length > 128) {
      throw new AuthValidationError(
        'AUTH_PASSWORD_INVALID',
        'Password must be between 8 and 128 characters.',
        { minLength: 8, maxLength: 128 },
      );
    }

    if (await this.authRepository.existsUserByEmail(email.value)) {
      throw new EmailAlreadyExistsError(email.value);
    }

    const rawHash = await this.passwordHasher.hash(input.password);
    const passwordHash = PasswordHash.fromHash(rawHash);

    const user = await this.authRepository.createUser({
      email: email.value,
      passwordHash: passwordHash.value,
      firstName,
      lastName,
    });

    await this.verificationDispatch.sendEmailVerification(user.id, user.email);
    return user;
  }
}