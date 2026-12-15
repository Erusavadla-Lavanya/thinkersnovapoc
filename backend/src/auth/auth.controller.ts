import { Body, Controller, Post, Get, Req, Res, UnauthorizedException, Param, Patch, BadRequestException } from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService, REFRESH_COOKIE } from './auth.service';
import { TenantsService } from './tenants.service';
import { PlatformOverviewService } from './platform-overview.service';
import { ForgotPasswordDto, LoginDto, RefreshTokenDto, RegisterTenantDto, ResetPasswordDto } from './dto/auth.dto';
import { Public } from './public.decorator';
import { Roles } from './roles.decorator';
import { CognitoAuthGuard } from './cognito-auth.guard';
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly tenantsService: TenantsService,
    private readonly platformOverviewService: PlatformOverviewService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.authService.login(dto, res);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('oauth-login')
  async oauthLogin(@Body() body: { idToken?: string; email?: string }, @Res({ passthrough: true }) res: Response) {
    if (!body?.idToken) {
      throw new BadRequestException('ID token is required');
    }
    return this.authService.oauthLogin(body.idToken, res);
  }

  @Public()
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = CognitoAuthGuard.extractToken(req);
    return this.authService.logout(token, req.cookies?.[REFRESH_COOKIE], res);
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post('refresh')
  async refresh(@Req() req: Request, @Body() body: RefreshTokenDto, @Res({ passthrough: true }) res: Response) {
    return this.authService.refresh(req.cookies?.[REFRESH_COOKIE] || body?.refreshToken, res);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.email, dto.code, dto.newPassword);
  }

  @Get('me')
  async me(@Req() req: Request) {
    const user = (req as any).user;
    if (!user) {
      throw new UnauthorizedException('No active session found');
    }
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        permissions: user.permissions,
      }
    };
  }

  // Public self-registration (creates pending tenant)
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async selfRegister(@Body() dto: RegisterTenantDto) {
    return this.tenantsService.selfRegisterTenant(dto);
  }

  // Super Admin registers tenant
  @Roles('super_admin')
  @Post('register-tenant')
  async registerTenant(@Body() dto: RegisterTenantDto) {
    return this.tenantsService.registerTenant(dto);
  }

  // Super Admin toggle activation
  @Roles('super_admin')
  @Patch('tenants/:id/toggle')
  async toggleTenant(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.tenantsService.toggleTenantActivation(id, isActive);
  }

  // Super Admin toggle module status
  @Roles('super_admin')
  @Patch('tenants/:tenantId/modules/:moduleId/toggle-status')
  async toggleModuleStatus(
    @Param('tenantId') tenantId: string,
    @Param('moduleId') moduleId: string,
  ) {
    return this.tenantsService.toggleModuleStatus(tenantId, moduleId);
  }

  // Super Admin dashboard: read-only platform totals, module usage, plans and recent activity
  @Roles('super_admin')
  @Get('platform/overview')
  async getPlatformOverview() {
    return this.platformOverviewService.getOverview();
  }

  // Super Admin list tenants
  @Roles('super_admin')
  @Get('tenants')
  async getTenants() {
    return this.tenantsService.getTenants();
  }

  // Super Admin list logs
  @Roles('super_admin')
  @Get('system/logs')
  async getSystemLogs() {
    return this.tenantsService.getSystemLogs();
  }

  // Super Admin list templates
  @Roles('super_admin')
  @Get('system/templates')
  async getEmailTemplates() {
    return this.tenantsService.getEmailTemplates();
  }

  // Super Admin update template
  @Roles('super_admin')
  @Patch('system/templates/:id')
  async updateEmailTemplate(@Param('id') id: string, @Body('subject') subject: string, @Body('body') body: string) {
    return this.tenantsService.updateEmailTemplate(id, subject, body);
  }
}
