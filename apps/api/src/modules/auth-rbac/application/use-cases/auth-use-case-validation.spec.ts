import { describe, expect, it, vi } from 'vitest';
import { RegisterUseCase } from './register.use-case.js';
import { ResetPasswordUseCase } from './reset-password.use-case.js';
import { AcceptInvitationUseCase } from './accept-invitation.use-case.js';
import type {
  AuthRbacRepositoryPort,
  CreateAuthUserInput,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import type { PasswordHasherPort } from '@auth-rbac/domain/ports/password-hasher.port.js';

const validRegistration = {
  email: 'user@example.com',
  password: 'correct-password',
  firstName: 'Ada',
  lastName: 'Lovelace',
};

function createRegisterUseCase() {
  const repository = {
    existsUserByEmail: vi.fn(async () => false),
    createUser: vi.fn(async (input: CreateAuthUserInput) => ({
      id: 'user-id',
      email: input.email,
      firstName: input.firstName,
      lastName: input.lastName,
      emailVerifiedAt: null,
      isActive: true,
      createdAt: new Date(),
    })),
  };
  const passwordHasher = {
    hash: vi.fn(async () => 'password-hash'),
    verify: vi.fn(async () => true),
  } satisfies PasswordHasherPort;
  const verificationDispatch = {
    sendEmailVerification: vi.fn(async () => undefined),
    sendPasswordReset: vi.fn(async () => undefined),
  };
  const useCase = new RegisterUseCase(
    repository as unknown as AuthRbacRepositoryPort,
    passwordHasher,
    verificationDispatch,
  );
  return { useCase, repository, passwordHasher, verificationDispatch };
}

describe('RegisterUseCase validation', () => {
  it('validates names, password length, and email format', async () => {
    const { useCase, repository } = createRegisterUseCase();

    await expect(
      useCase.execute({ ...validRegistration, email: 'invalid' }),
    ).rejects.toMatchObject({ code: 'AUTH_INVALID_EMAIL' });
    await expect(
      useCase.execute({ ...validRegistration, firstName: '  ' }),
    ).rejects.toMatchObject({
      code: 'AUTH_FIRST_NAME_REQUIRED',
      details: { field: 'firstName' },
    });
    await expect(
      useCase.execute({ ...validRegistration, lastName: '  ' }),
    ).rejects.toMatchObject({
      code: 'AUTH_LAST_NAME_REQUIRED',
      details: { field: 'lastName' },
    });
    await expect(
      useCase.execute({ ...validRegistration, firstName: 'A'.repeat(81) }),
    ).rejects.toMatchObject({
      code: 'AUTH_NAME_TOO_LONG',
      details: { maxLength: 80 },
    });
    await expect(
      useCase.execute({ ...validRegistration, password: 'short' }),
    ).rejects.toMatchObject({
      code: 'AUTH_PASSWORD_INVALID',
      details: { minLength: 8, maxLength: 128 },
    });
    await expect(
      useCase.execute({ ...validRegistration, password: 'P'.repeat(129) }),
    ).rejects.toMatchObject({ code: 'AUTH_PASSWORD_INVALID' });
    expect(repository.existsUserByEmail).not.toHaveBeenCalled();
  });

  it('reports duplicate emails with the normalized address', async () => {
    const { useCase, repository } = createRegisterUseCase();
    repository.existsUserByEmail.mockResolvedValue(true);

    await expect(useCase.execute(validRegistration)).rejects.toMatchObject({
      code: 'AUTH_EMAIL_ALREADY_EXISTS',
      details: { email: 'user@example.com' },
    });
  });

  it('trims names and normalizes email when registering', async () => {
    const { useCase, repository } = createRegisterUseCase();
    await useCase.execute({
      ...validRegistration,
      email: '  User@Example.com ',
      firstName: '  Ada ',
      lastName: ' Lovelace  ',
    });
    expect(repository.existsUserByEmail).toHaveBeenCalledWith(
      'user@example.com',
    );
    expect(repository.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'user@example.com',
        firstName: 'Ada',
        lastName: 'Lovelace',
      }),
    );
  });
});

describe('ResetPasswordUseCase validation', () => {
  function createUseCase() {
    const repository = {
      resetPasswordWithToken: vi.fn(async () => undefined),
    } satisfies Pick<AuthRbacRepositoryPort, 'resetPasswordWithToken'>;
    const passwordHasher = {
      hash: vi.fn(async () => 'password-hash'),
      verify: vi.fn(async () => true),
    } satisfies PasswordHasherPort;
    return {
      useCase: new ResetPasswordUseCase(repository, passwordHasher),
      repository,
      passwordHasher,
    };
  }

  it('requires a token and valid password length', async () => {
    const { useCase, repository, passwordHasher } = createUseCase();
    await expect(
      useCase.execute({ token: '   ', password: 'new-password' }),
    ).rejects.toMatchObject({
      code: 'AUTH_RESET_TOKEN_REQUIRED',
      details: { field: 'token' },
    });
    await expect(
      useCase.execute({ token: 'token', password: 'short' }),
    ).rejects.toMatchObject({
      code: 'AUTH_PASSWORD_INVALID',
      details: { minLength: 8, maxLength: 128 },
    });
    await expect(
      useCase.execute({ token: 'token', password: 'P'.repeat(129) }),
    ).rejects.toMatchObject({ code: 'AUTH_PASSWORD_INVALID' });
    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(repository.resetPasswordWithToken).not.toHaveBeenCalled();
  });

  it('hashes a trimmed token', async () => {
    const { useCase, repository, passwordHasher } = createUseCase();
    await useCase.execute({ token: '  token  ', password: 'new-password' });
    expect(passwordHasher.hash).toHaveBeenCalledWith('new-password');
    expect(repository.resetPasswordWithToken).toHaveBeenCalledOnce();
  });
});

describe('AcceptInvitationUseCase validation', () => {
  it('requires a non-empty invitation token', async () => {
    const repository = {
      acceptInvitation: vi.fn(async () => ({
        organizationId: 'organization-id',
        organizationName: 'Acme',
        memberId: 'member-id',
        memberName: 'Ada Lovelace',
        roles: [],
        permissions: [],
      })),
    } satisfies Pick<AuthRbacRepositoryPort, 'acceptInvitation'>;
    const useCase = new AcceptInvitationUseCase(repository);

    await expect(
      useCase.execute({ token: '   ', userId: 'user-id' }),
    ).rejects.toMatchObject({
      code: 'AUTH_INVITATION_TOKEN_REQUIRED',
      details: { field: 'token' },
    });
    expect(repository.acceptInvitation).not.toHaveBeenCalled();
  });
});
