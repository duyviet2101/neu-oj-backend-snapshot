import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerRequest } from '@nestjs/throttler';
import { AuthService } from '@/modules/auth/auth.service';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  @Inject(AuthService)
  private readonly authService: AuthService;

  protected throwThrottlingException(
    context: any,
    throttlerLimitDetail: any,
  ): Promise<void> {
    // timeToExpire is already in seconds
    const retryAfterSeconds = Math.ceil(throttlerLimitDetail.timeToExpire);
    const retryAfterMs = retryAfterSeconds * 1000;

    throw new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${retryAfterSeconds} giây.`,
        error: 'Too Many Requests',
        retryAfter: retryAfterSeconds,
        retryAfterMs: retryAfterMs,
        limit: throttlerLimitDetail.limit,
        remaining: 0,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const [type, token] = request.headers?.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }

  private getUserIdFromRequest(request: any): string | null {
    // Nếu AuthGuard đã chạy trước và set user
    if (request.user?.id) {
      return request.user.id;
    }

    // Nếu không, tự verify token
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      return null;
    }

    try {
      const payload = this.authService.verifyAccessToken(token);
      return payload?.id || null;
    } catch {
      return null;
    }
  }

  protected async getTracker(req: Record<string, any>): Promise<string> {
    const userId = this.getUserIdFromRequest(req);
    // Nếu user đã đăng nhập, dùng user ID làm tracker
    // Nếu không, dùng IP
    return userId || req.ip;
  }

  protected async handleRequest(
    requestProps: ThrottlerRequest,
  ): Promise<boolean> {
    const {
      context,
      limit,
      ttl,
      throttler,
      blockDuration,
      getTracker,
      generateKey,
    } = requestProps;
    const request = context.switchToHttp().getRequest();

    const userId = this.getUserIdFromRequest(request);

    let adjustedLimit = limit;
    if (userId) {
      adjustedLimit = limit * 3;
    }

    return super.handleRequest({
      context,
      limit: adjustedLimit,
      ttl,
      throttler,
      blockDuration,
      getTracker,
      generateKey,
    });
  }
}
