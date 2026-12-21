import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { InvalidCredentialsError } from '@auth-rbac/domain/errors/invalid-credentials.error.js';
import type {
  AccessTokenInput,
  AuthTokenServicePort,
  RefreshTokenInput,
  RefreshTokenPayload,
} from '@auth-rbac/domain/ports/auth-token-service.port.js';
import type { AccessTokenClaims } from '@auth-rbac/application/contracts/token-claims.js';

const DEFAULT_ACCESS_TTL_SECONDS = 15 * 60;
const DEFAULT_REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

function requiredSecret(name: string): string {
  const secret = process.env[name];
  if (!secret) {
    throw new Error(`${name} is required`);
  }
  return secret;
}

function ttlSeconds(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
}

@Injectable()
export class AuthTokenService implements AuthTokenServicePort {
  constructor(private readonly jwtService: JwtService) {}

  issueAccessToken(input: AccessTokenInput): string {
    const now = Math.floor(Date.now() / 1000);
    const payload: AccessTokenClaims = {
      sub: input.userId,
      jti: randomUUID(),
      typ: 'access',
      orgId: input.organizationId,
      memberId: input.memberId,
      roles: input.roles,
      iss: process.env.JWT_ISSUER ?? 'stockflow',
      aud: process.env.JWT_AUDIENCE ?? 'stockflow-api',
      iat: now,
      exp:
        now + ttlSeconds('JWT_ACCESS_TTL_SECONDS', DEFAULT_ACCESS_TTL_SECONDS),
    };

    return this.jwtService.sign(payload, {
      secret: requiredSecret('JWT_ACCESS_SECRET'),
      issuer: payload.iss,
      audience: payload.aud,
    });
  }

  issueRefreshToken(input: RefreshTokenInput): string {
    const now = Math.floor(Date.now() / 1000);
    const payload: RefreshTokenPayload = {
      sub: input.userId,
      sid: input.sessionId,
      orgId: input.organizationId,
      deviceId: input.deviceId,
      typ: 'refresh',
      iss: process.env.JWT_ISSUER ?? 'stockflow',
      aud: process.env.JWT_AUDIENCE ?? 'stockflow-api',
      iat: now,
      exp:
        now +
        ttlSeconds('JWT_REFRESH_TTL_SECONDS', DEFAULT_REFRESH_TTL_SECONDS),
    };

    return this.jwtService.sign(payload, {
      secret: requiredSecret('JWT_REFRESH_SECRET'),
      issuer: payload.iss,
      audience: payload.aud,
    });
  }

  verifyRefreshToken(token: string): RefreshTokenPayload {
    try {
      const payload = this.jwtService.verify<RefreshTokenPayload>(token, {
        secret: requiredSecret('JWT_REFRESH_SECRET'),
        issuer: process.env.JWT_ISSUER ?? 'stockflow',
        audience: process.env.JWT_AUDIENCE ?? 'stockflow-api',
      });

      if (payload.typ !== 'refresh' || !payload.sub || !payload.sid) {
        throw new InvalidCredentialsError();
      }
      return payload;
    } catch {
      throw new InvalidCredentialsError();
    }
  }
}
