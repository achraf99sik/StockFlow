import { UnauthorizedError } from '@shared/errors/domain-error.js';

export class InvalidCredentialsError extends UnauthorizedError {
  constructor() {
    super('AUTH_INVALID_CREDENTIALS', 'Invalid email or password.');
  }
}