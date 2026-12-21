import { ConflictError } from '@shared/errors/domain-error.js';

export class EmailAlreadyExistsError extends ConflictError {
  constructor(email: string) {
    super(
      'AUTH_EMAIL_ALREADY_EXISTS',
      `An account with email "${email}" already exists.`,
      { email },
    );
  }
}