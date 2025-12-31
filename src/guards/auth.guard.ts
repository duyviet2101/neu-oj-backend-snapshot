import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  Inject,
} from '@nestjs/common';
import { AuthService } from '@/modules/auth/auth.service';
import { Reflector } from '@nestjs/core';
import { IS_AUTH_OPTIONAL, IS_PUBLIC } from '@/constants/app.constant';
import { Request } from 'express';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { SessionData } from '@/modules/auth/types/session.type';
import { SESSION_REDIS_PREFIX } from '@/constants/cache.constant';
import { ErrorCode } from '@/constants/error-code.constant';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic =
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
        context.getHandler(),
        context.getClass(),
      ]) || context.getClass().name === 'PrometheusController';

    if (isPublic) return true;

    const isAuthOptional = this.reflector.getAllAndOverride<boolean>(
      IS_AUTH_OPTIONAL,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest();
    const accessToken = this.extractTokenFromHeader(request);

    if (isAuthOptional && !accessToken) {
      return true;
    }

    if (!accessToken) {
      throw new UnauthorizedException();
    }

    request['user'] = this.authService.verifyAccessToken(accessToken);

    // Validate sessionId from JWT against stored session
    const userId = request['user'].id;
    const sessionIdFromToken = request['user'].sessionId;
    const sessionKey = `${SESSION_REDIS_PREFIX}${userId}`;
    const session = await this.cacheManager.get<SessionData>(sessionKey);

    if (!session) {
      throw new UnauthorizedException({
        message: 'Session expired or invalid',
        errorCode: ErrorCode.SESSION_EXPIRED,
      });
    }

    if (session.sessionId !== sessionIdFromToken) {
      throw new UnauthorizedException({
        message: 'You have been logged in from another device',
        errorCode: ErrorCode.SESSION_INVALIDATED,
      });
    }

    if (request['user'].id === '6847dc9e30ecc92739868e43') {
      throw new UnauthorizedException();
    }

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
