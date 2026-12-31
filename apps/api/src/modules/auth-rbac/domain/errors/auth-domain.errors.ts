import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '@shared/errors/domain-error.js';

export class AuthPermissionDeniedError extends ForbiddenError {
  constructor(permissionKey: string) {
    super(
      'AUTH_PERMISSION_DENIED',
      `Permission "${permissionKey}" is required.`,
      { permissionKey },
    );
  }
}

export class AuthSessionNotFoundError extends NotFoundError {
  constructor() {
    super('AUTH_SESSION_NOT_FOUND', 'The refresh session was not found.');
  }
}

export class AuthInvitationInvalidError extends UnauthorizedError {
  constructor() {
    super(
      'AUTH_INVITATION_INVALID',
      'The invitation is invalid, expired, or no longer available.',
    );
  }
}

export class AuthInvitationAlreadyAcceptedError extends ConflictError {
  constructor() {
    super(
      'AUTH_INVITATION_ALREADY_ACCEPTED',
      'The invitation has already been accepted.',
    );
  }
}

export class AuthPasswordResetInvalidError extends UnauthorizedError {
  constructor() {
    super(
      'AUTH_PASSWORD_RESET_INVALID',
      'The password reset token is invalid or expired.',
    );
  }
}

export class AuthRoleOrMemberNotFoundError extends NotFoundError {
  constructor(details?: { memberId?: string; roleId?: string }) {
    super(
      'AUTH_ROLE_OR_MEMBER_NOT_FOUND',
      'The organization member or role was not found.',
      details,
    );
  }
}

export class AuthRoleNotFoundError extends NotFoundError {
  constructor(roleId: string) {
    super(
      'AUTH_ROLE_NOT_FOUND',
      'The organization role was not found.',
      { roleId },
    );
  }
}

export class AuthMemberNotFoundError extends NotFoundError {
  constructor(memberId: string) {
    super(
      'AUTH_MEMBER_NOT_FOUND',
      'The organization member was not found.',
      { memberId },
    );
  }
}

export class AuthPermissionKeysRequiredError extends ValidationError {
  constructor() {
    super(
      'AUTH_PERMISSION_KEYS_REQUIRED',
      'At least one permission key is required.',
    );
  }
}

export class AuthPermissionNotFoundError extends ValidationError {
  constructor(missingKeys: string[]) {
    super(
      'AUTH_PERMISSION_NOT_FOUND',
      missingKeys.length === 1
        ? `Permission "${missingKeys[0]}" was not found.`
        : 'One or more permission keys were not found.',
      { missingKeys },
    );
  }
}

export class AuthValidationError extends ValidationError {
  constructor(
    code: string,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(code, message, details);
  }
}
