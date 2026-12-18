import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type * as AuthRequestTypes from '@shared/http/auth-request.types.js';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  override handleRequest<TUser = AuthRequestTypes.JwtAuthUser>(
    err: unknown,
    user: unknown,
    info: unknown,
    _context: ExecutionContext,
    _status?: unknown,
  ): TUser {
    if (err) {
      throw err instanceof UnauthorizedException
        ? err
        : new UnauthorizedException('Invalid authentication token');
    }

    const candidate = user as AuthRequestTypes.JwtAuthUser | null | undefined;
    if (!candidate?.userId) {
      const reason =
        info instanceof Error && info.name === 'TokenExpiredError'
          ? 'Access token has expired'
          : 'Missing or invalid access token';
      throw new UnauthorizedException(reason);
    }

    return candidate as TUser;
  }
}