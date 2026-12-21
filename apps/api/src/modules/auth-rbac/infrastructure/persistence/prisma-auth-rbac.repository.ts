import { Inject, Injectable } from '@nestjs/common';
import {
  type AuthRbacRepositoryPort,
  type AuthUserRecord,
  type CreateAuthUserInput,
} from '@auth-rbac/domain/ports/auth-rbac.repository.port.js';
import { mapPrismaError } from '@shared/prisma/prisma-error.mapper.js';
import { PrismaService } from '@prisma/prisma.service.js';
import { EmailAlreadyExistsError } from '@auth-rbac/domain/errors/email-already-exists.error.js';

interface PrismaUniqueErrorLike {
  code?: string;
  meta?: { target?: unknown; modelName?: string };
}

function isEmailUniqueConflict(err: unknown): boolean {
  const e = err as PrismaUniqueErrorLike | null;
  if (e?.code !== 'P2002') return false;

  const target = Array.isArray(e.meta?.target)
    ? e.meta.target.join(',')
    : String(e.meta?.target ?? '');

  return target.includes('email');
}

@Injectable()
export class PrismaAuthRbacRepository implements AuthRbacRepositoryPort {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async existsUserByEmail(email: string): Promise<boolean> {
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    return existing !== null;
  }

  async createUser(input: CreateAuthUserInput): Promise<AuthUserRecord> {
  try {
    return await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        emailVerifiedAt: true,
        isActive: true,
        createdAt: true,
      },
    });
  } catch (err) {
    if (isEmailUniqueConflict(err)) {
      throw new EmailAlreadyExistsError(input.email);
    }
    throw mapPrismaError(err);
  }
}
}