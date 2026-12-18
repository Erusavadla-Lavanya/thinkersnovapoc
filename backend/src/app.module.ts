import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { EmployeesModule } from './employees/employees.module';
import { PayrollModule } from './payroll/payroll.module';
import { AttendanceModule } from './attendance/attendance.module';
import { CompaniesModule } from './companies/companies.module';
import { LeaveModule } from './leave/leave.module';
import { AiModule } from './ai/ai.module';
import { RagModule } from './rag/rag.module';
import { AidlcModule } from './aidlc/aidlc.module';
import { MailModule } from './mail/mail.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ProfileModule } from './profile/profile.module';
import { HealthModule } from './health/health.module';
import { TenantMiddleware } from './prisma/tenant.middleware';
import { AuditInterceptor } from './auth/audit.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    // Rate limiting per client IP. Default: RATE_LIMIT_PER_MINUTE requests per minute (300 if unset).
    // Sign-in, password-reset, registration and AI endpoints set stricter limits with @Throttle().
    ThrottlerModule.forRoot([
      { name: 'default', ttl: 60_000, limit: Number(process.env.RATE_LIMIT_PER_MINUTE) || 300 },
    ]),
    PrismaModule,
    MailModule,
    AuthModule,
    EmployeesModule,
    PayrollModule,
    AttendanceModule,
    CompaniesModule,
    LeaveModule,
    AiModule,
    RagModule,
    AidlcModule,
    DashboardModule,
    ProfileModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TenantMiddleware).forRoutes('*');
  }
}
