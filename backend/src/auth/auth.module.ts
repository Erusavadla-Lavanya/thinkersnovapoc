import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CognitoService } from './cognito.service';
import { TenantsService } from './tenants.service';
import { PlatformOverviewService } from './platform-overview.service';
import { RedisService } from './redis.service';
import { CognitoAuthGuard } from './cognito-auth.guard';
import { TenantContextGuard } from './tenant-context.guard';
import { PermissionsGuard } from './permissions.guard';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    CognitoService,
    TenantsService,
    PlatformOverviewService,
    RedisService,
    {
      provide: APP_GUARD,
      useClass: CognitoAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: TenantContextGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
  exports: [AuthService, CognitoService, TenantsService, RedisService],
})
export class AuthModule {}
