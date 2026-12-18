import { ConflictError } from '@shared/errors/domain-error.js';

export class OrganizationSlugAlreadyExistsError extends ConflictError {
  constructor(slug: string) {
    super(
      'ORGANIZATION_SLUG_ALREADY_EXISTS',
      `Organization slug already in use: ${slug}`,
      { slug },
    );
  }
}