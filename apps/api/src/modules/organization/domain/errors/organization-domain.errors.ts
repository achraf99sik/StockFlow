import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@shared/errors/domain-error.js';

export class OrganizationNotFoundError extends NotFoundError {
  constructor() {
    super('ORG_NOT_FOUND', 'The organization was not found.');
  }
}

export class OrganizationPermissionDeniedError extends ForbiddenError {
  constructor(permissionKey: string) {
    super(
      'ORG_PERMISSION_DENIED',
      `Permission "${permissionKey}" is required.`,
      { permissionKey },
    );
  }
}

export class OrganizationMembershipNotFoundError extends NotFoundError {
  constructor(organizationId: string, userId?: string) {
    super(
      'ORG_MEMBERSHIP_NOT_FOUND',
      'An active membership for this organization was not found.',
      { organizationId, ...(userId ? { userId } : {}) },
    );
  }
}

export class OrganizationNameRequiredError extends ValidationError {
  constructor() {
    super('ORG_NAME_REQUIRED', 'Organization name cannot be empty.');
  }
}

export class OrganizationUpdateEmptyError extends ValidationError {
  constructor() {
    super(
      'ORG_UPDATE_EMPTY',
      'Provide at least one field to update.',
    );
  }
}

export class OrganizationSlugInvalidError extends ValidationError {
  constructor(slug: string) {
    super(
      'ORG_SLUG_INVALID',
      'Use lowercase letters, numbers, and single hyphens only (for example my-org).',
      { slug },
    );
  }
}

export class OrganizationSlugAlreadyExistsError extends ConflictError {
  constructor(slug: string) {
    super(
      'ORG_SLUG_ALREADY_EXISTS',
      `Organization slug "${slug}" is already in use.`,
      { slug },
    );
  }
}

export class OrganizationTimezoneInvalidError extends ValidationError {
  constructor(timezone: string) {
    super(
      'ORG_TIMEZONE_INVALID',
      `"${timezone}" is not a valid timezone.`,
      { timezone },
    );
  }
}

export class OrganizationCurrencyInvalidError extends ValidationError {
  constructor(currency: string) {
    super(
      'ORG_CURRENCY_INVALID',
      'Use a 3-letter currency code (for example USD or MAD).',
      { currency },
    );
  }
}
