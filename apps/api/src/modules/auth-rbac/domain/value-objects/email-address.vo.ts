import { ValidationError } from '@shared/errors/domain-error.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class EmailAddress {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static create(raw: string): EmailAddress {
    const normalized = raw.trim().toLowerCase();

    if (
      normalized.length === 0 ||
      normalized.length > 255 ||
      !EMAIL_PATTERN.test(normalized)
    ) {
      throw new ValidationError(
        'AUTH_INVALID_EMAIL',
        'Email address is not valid.',
      );
    }

    return new EmailAddress(normalized);
  }

  equals(other: EmailAddress): boolean {
    return this.value === other.value;
  }
}