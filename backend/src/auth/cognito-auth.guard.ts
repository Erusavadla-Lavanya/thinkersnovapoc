import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CognitoService } from './cognito.service';
import { RedisService } from './redis.service';
import { IS_PUBLIC_KEY } from './public.decorator';

@Injectable()
export class CognitoAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly cognitoService: CognitoService,
    private readonly redisService: RedisService,
  ) {}

  static extractToken(request: any): string | undefined {
    const header = request.headers?.authorization;
    if (header && header.startsWith('Bearer ')) {
      return header.slice(7).trim();
    }
    return request.cookies?.['access_token'];
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();
    const token = CognitoAuthGuard.extractToken(request);

    if (isPublic) {
      if (token) {
        try {
          request.cognitoClaims = await this.cognitoService.verifyCognitoToken(token);
          request.accessToken = token;
        } catch {
          // Public route: ignore invalid/expired token
        }
      }
      return true;
    }

    if (!token) {
      throw new UnauthorizedException('Authentication token missing');
    }

    const isBlacklisted = await this.redisService.exists(`blacklist:${token}`);
    if (isBlacklisted) {
      throw new UnauthorizedException('Token is blacklisted');
    }

    request.cognitoClaims = await this.cognitoService.verifyCognitoToken(token);
    request.accessToken = token;
    return true;
  }
}
