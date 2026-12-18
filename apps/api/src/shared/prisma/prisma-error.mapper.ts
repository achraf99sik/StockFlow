import { ConflictError, NotFoundError } from '@shared/errors/domain-error.js';

interface PrismaKnownErrorLike {
  code?: string;
  meta?: { target?: unknown; modelName?: string };
}

function isPrismaKnownError(err: unknown): err is PrismaKnownErrorLike {
  return typeof err === 'object' && err !== null && 'code' in err;
}

export function mapPrismaError(err: unknown): unknown {
  if (!isPrismaKnownError(err)) return err;

  if (err.code === 'P2002') {
    const target = Array.isArray(err.meta?.target)
      ? err.meta.target.join(',')
      : String(err.meta?.target ?? '');

    if (target.includes('slug')) {
      return new ConflictError(
        'ORGANIZATION_SLUG_ALREADY_EXISTS',
        'Organization slug already in use',
      );
    }

    return new ConflictError('UNIQUE_CONSTRAINT_VIOLATION', 'Resource already exists', {
      target,
    });
  }

  if (err.code === 'P2025') {
    return new NotFoundError('RESOURCE_NOT_FOUND', 'Requested record was not found');
  }

  return err;
}