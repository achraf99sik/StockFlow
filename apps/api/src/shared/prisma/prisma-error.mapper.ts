// apps/api/src/shared/prisma/prisma-error.mapper.ts
import { ConflictError, NotFoundError } from '@shared/errors/domain-error.js';

interface PrismaKnownErrorLike {
  code?: string;
  meta?: { target?: unknown; modelName?: string };
}

export function mapPrismaError(
  err: unknown,
  context?: { conflictError?: ConflictError; notFoundError?: NotFoundError },
): ConflictError | NotFoundError | null {
  const e = err as PrismaKnownErrorLike | null;
  if (!e?.code) return null;

  if (e.code === 'P2002') {
    return (
      context?.conflictError ??
      new ConflictError('DB_UNIQUE_CONSTRAINT', 'Resource already exists.', {
        target: e.meta?.target,
      })
    );
  }

  if (e.code === 'P2025') {
    return (
      context?.notFoundError ??
      new NotFoundError('DB_RECORD_NOT_FOUND', 'Requested record was not found.', {
        model: e.meta?.modelName,
      })
    );
  }

  return null;
}