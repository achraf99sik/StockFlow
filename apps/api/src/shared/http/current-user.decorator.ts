import {
  createParamDecorator,
  type ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedRequest, JwtAuthUser } from './auth-request.types.js';

export type CurrentUserField = keyof JwtAuthUser;

export const CurrentUser = createParamDecorator(
  (field: CurrentUserField | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user?.userId) {
      throw new UnauthorizedException('Missing or invalid JWT user context');
    }

    return field ? user[field] : user;
  },
);