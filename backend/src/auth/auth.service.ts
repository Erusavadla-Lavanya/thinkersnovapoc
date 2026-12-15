import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from './redis.service';
import { LoginDto } from './dto/auth.dto';
import { Response } from 'express';
import { CognitoService, CognitoTokens } from './cognito.service';

export const REFRESH_COOKIE = 'refresh_token';
const REFRESH_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // Cognito default refresh-token lifetime

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cognitoService: CognitoService,
  ) {}

  // Get permissions list based on role
  getPermissions(role: string): string[] {
    if (role === 'super_admin') {
      return ['tenant:read', 'tenant:write', 'module:write', 'system:read', 'system:write'];
    }
    if (role === 'tenant_admin') {
      return [
        'employee:read', 'employee:write',
        'payroll:read', 'payroll:write',
        'attendance:read', 'attendance:write',
        'leave:read', 'leave:write',
        'module:read', 'module:write',
        'settings:write'
      ];
    }
    return [
      'employee:read',
      'attendance:read', 'attendance:write',
      'leave:read', 'leave:write',
      'payroll:read'
    ];
  }

  /**
   * Resolves the local profile for a verified Cognito identity.
   * Role and tenant come only from PostgreSQL: users are provisioned by tenant
   * registration or employee creation. Token attributes such as custom:role are
   * never trusted to create a profile, since they could grant admin access.
   */
  private async resolveLocalUser(info: { sub?: string; email: string }): Promise<any> {
    let existing: any = null;
    if (info.sub) {
      existing = await this.prisma.auth.findUnique({
        where: { cognitoSub: info.sub },
        include: { company: true },
      });
    }
    if (!existing) {
      existing = await this.prisma.auth.findUnique({
        where: { email: info.email },
        include: { company: true },
      });
    }
    if (!existing) {
      throw new UnauthorizedException('User is not provisioned in the application database');
    }
    if (existing.cognitoSub && info.sub && existing.cognitoSub !== info.sub) {
      throw new UnauthorizedException('Account identity mismatch');
    }

    const authUser = await this.prisma.auth.update({
      where: { id: existing.id },
      data: {
        cognitoSub: info.sub || existing.cognitoSub,
        lastLoginAt: new Date(),
      },
      include: { company: true },
    });

    if (authUser.company && !authUser.company.isActive) {
      throw new UnauthorizedException(
        authUser.company.status === 'pending'
          ? 'Your organization is awaiting approval by the platform administrator'
          : 'Organization has been suspended',
      );
    }

    return authUser;
  }

  private cookieBase() {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
    };
  }

  /** Sets the access-token cookie to expire together with the token itself. */
  private setAccessCookie(res: Response, token: string, expiresInSeconds: number) {
    res.cookie('access_token', token, { ...this.cookieBase(), maxAge: expiresInSeconds * 1000 });
  }

  /** Refresh token lives only in an httpOnly cookie scoped to the auth routes. */
  private setRefreshCookie(res: Response, refreshToken: string) {
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...this.cookieBase(),
      path: '/api/auth',
      maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    });
  }

  private toSessionUser(authUser: any) {
    return {
      id: authUser.id,
      email: authUser.email,
      role: authUser.role,
      tenantId: authUser.tenantId,
      permissions: this.getPermissions(authUser.role),
    };
  }

  async login(dto: LoginDto, res: Response) {
    const cleanEmail = dto.email.toLowerCase().trim();
    const tokens: CognitoTokens = await this.cognitoService.signInWithPassword(cleanEmail, dto.password);

    const claims = await this.cognitoService.verifyCognitoToken(tokens.idToken);
    const email = (claims.email || cleanEmail).toLowerCase().trim();
    const authUser = await this.resolveLocalUser({ sub: claims.sub, email });

    await this.redisService.set(`user:${email}`, JSON.stringify(authUser));

    this.setAccessCookie(res, tokens.accessToken, tokens.expiresIn);
    if (tokens.refreshToken) {
      this.setRefreshCookie(res, tokens.refreshToken);
    }
    return {
      user: this.toSessionUser(authUser),
      tokens: {
        accessToken: tokens.accessToken,
        idToken: tokens.idToken,
        expiresIn: tokens.expiresIn,
      },
    };
  }

  async oauthLogin(idToken: string, res: Response) {
    const claims = await this.cognitoService.verifyCognitoToken(idToken);
    const email = (claims.email || '').toLowerCase().trim();
    if (!email) {
      throw new UnauthorizedException('Email could not be resolved from token');
    }

    const authUser = await this.resolveLocalUser({ sub: claims.sub, email });

    await this.redisService.set(`user:${email}`, JSON.stringify(authUser));

    const exp = typeof claims.exp === 'number' ? claims.exp : 0;
    const remaining = Math.max(60, exp - Math.floor(Date.now() / 1000));
    this.setAccessCookie(res, idToken, remaining);
    return { user: this.toSessionUser(authUser) };
  }

  /** Issues fresh tokens from the refresh-token cookie (or body, for non-browser clients). */
  async refresh(refreshToken: string | undefined, res: Response) {
    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token, please sign in again');
    }
    const tokens = await this.cognitoService.refreshTokens(refreshToken);
    const claims = await this.cognitoService.verifyCognitoToken(tokens.idToken);
    const email = (claims.email || '').toLowerCase().trim();
    const authUser = await this.resolveLocalUser({ sub: claims.sub, email });

    this.setAccessCookie(res, tokens.accessToken, tokens.expiresIn);
    return {
      user: this.toSessionUser(authUser),
      tokens: {
        accessToken: tokens.accessToken,
        idToken: tokens.idToken,
        expiresIn: tokens.expiresIn,
      },
    };
  }

  async logout(token: string | undefined, refreshToken: string | undefined, res: Response) {
    if (token) {
      await this.redisService.set(`blacklist:${token}`, '1', 24 * 60 * 60);
    }
    if (refreshToken) {
      await this.cognitoService.revokeRefreshToken(refreshToken);
    }
    res.clearCookie('access_token', this.cookieBase());
    res.clearCookie(REFRESH_COOKIE, { ...this.cookieBase(), path: '/api/auth' });
    return { success: true };
  }

  async forgotPassword(email: string) {
    await this.cognitoService.forgotPassword(email);
    // Same response whether or not the account exists.
    return { success: true, message: 'If the account exists, a verification code has been sent.' };
  }

  async resetPassword(email: string, code: string, newPassword: string) {
    await this.cognitoService.confirmForgotPassword(email, code, newPassword);
    return { success: true };
  }
}
