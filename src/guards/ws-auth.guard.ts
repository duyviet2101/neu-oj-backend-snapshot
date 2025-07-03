import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from '@/modules/auth/auth.service';
import { Socket } from 'socket.io';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';

@Injectable()
export class WsAuthGuard implements CanActivate {
  private readonly logger = new Logger(WsAuthGuard.name);

  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client: Socket = context.switchToWs().getClient();

    try {
      const token = this.extractTokenFromHandshake(client);

      if (!token) {
        this.logger.warn(`No token provided for client ${client.id}`);
        throw new UnauthorizedException('No token provided');
      }

      const payload: JwtPayloadType = this.authService.verifyAccessToken(token);

      client.data.userId = payload.id;

      this.logger.log(
        `Client ${client.id} authenticated as user ${payload.id}`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Authentication failed for client ${client.id}: ${error.message}`,
      );
      client.disconnect(true);
      return false;
    }
  }

  private extractTokenFromHandshake(client: Socket): string | undefined {
    // Try to get token from query parameters
    const tokenFromQuery = client.handshake.query?.token as string;
    if (tokenFromQuery) {
      return tokenFromQuery;
    }

    // Try to get token from authorization header
    const authHeader = client.handshake.headers?.authorization;
    if (authHeader) {
      const [type, token] = authHeader.split(' ');
      return type === 'Bearer' ? token : undefined;
    }

    // Try to get token from auth query parameter (alternative format)
    const authFromQuery = client.handshake.auth?.token as string;
    if (authFromQuery) {
      return authFromQuery;
    }

    return undefined;
  }
}
