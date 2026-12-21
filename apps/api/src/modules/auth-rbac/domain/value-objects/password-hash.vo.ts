import { InvariantError } from '@shared/errors/domain-error.js';

export class PasswordHash {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static fromHash(hash: string): PasswordHash {
    const normalized = hash.trim();

    if (normalized.length === 0) {
      throw new InvariantError(
        'AUTH_INVALID_PASSWORD_HASH',
        'Password hash cannot be empty.',
      );
    }

    return new PasswordHash(normalized);
  }

  equals(other: PasswordHash): boolean {
    return this.value === other.value;
  }
}