import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { JwtAuthUser } from '@shared/http/auth-request.types.js';

interface AccessTokenPayload {
  sub: string;
  email?: string;
  orgId?: string;
  memberId?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is required');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
      issuer: process.env.JWT_ISSUER ?? 'stockflow',
      audience: process.env.JWT_AUDIENCE ?? 'stockflow-api',
    });
  }

  validate(payload: AccessTokenPayload): JwtAuthUser {
    return {
      userId: payload.sub,
      email: payload.email,
      organizationId: payload.orgId,
      memberId: payload.memberId,
    };
  }
}
