# Backend architecture

> Last verified: 2026-12-18
> Sources: backend/src/main.ts, backend/src/app.module.ts, backend/src/auth/auth.module.ts, backend/src/auth/audit.interceptor.ts, backend/src/prisma/prisma.service.ts, backend/src/prisma/tenant.middleware.ts, backend/src/prisma/prisma.module.ts

## Bootstrap (`main.ts`)

- Global prefix `api`; `helmet` security headers (`crossOriginResourcePolicy: same-site`); `cookie-parser`.
- `TRUST_PROXY` (hop count) sets Express `trust proxy` so `req.ip` is the client IP behind proxies.
- CORS: when `NODE_ENV !== 'production'`, `http://localhost:3000`–`3004` are allowed; plus `FRONTEND_URL` and comma-separated `CORS_ORIGINS`. `credentials: true`. Untrusted origins get no CORS headers.
- Global `ValidationPipe({ whitelist: true, transform: true })`.
- JSON bodies use the default limit; only `/api/profile/me/documents` accepts 5 MB.
- Connects Prisma at startup and logs success or failure (does not exit on failure).
- Listens on `PORT` or 4000.

## Modules (`app.module.ts`)

`ConfigModule.forRoot({ isGlobal: true })`, `ScheduleModule.forRoot()`, `PrismaModule`, `AuthModule`, `EmployeesModule`, `PayrollModule`, `AttendanceModule`, `CompaniesModule`, `LeaveModule`, `DashboardModule`, `ProfileModule`, `AiModule`, `RagModule`, `AidlcModule`, `HealthModule`, `ThrottlerModule.forRoot([{ ttl: 60s, limit: RATE_LIMIT_PER_MINUTE || 300 }])`.

## Request pipeline

1. `TenantMiddleware` (all routes): starts an AsyncLocalStorage store with `tenantId = null`.
2. Global guards (`APP_GUARD`): `AuthModule` registers, in order:
   - `CognitoAuthGuard`: token from `Authorization: Bearer` or `access_token` cookie; rejects blacklisted tokens (Redis `blacklist:<token>`); verifies with Cognito JWKS. `@Public()` routes pass without a token.
   - `TenantContextGuard`: loads `Auth` by `cognitoSub`, then by email; rejects unknown users and suspended companies; sets `request.user` and `TenantContext.tenantId`; enforces `@Roles(...)` and `@Permissions(...)`.
   - `PermissionsGuard`: for `/employees`, `/payroll`, `/attendance`, `/leave` paths, checks the tenant's `TenantModule` subscription and the role's `RolePermission` rows; `super_admin` bypasses.
   - `ThrottlerGuard` (registered in `AppModule`): per-IP limits; `@Throttle` overrides on auth and RAG routes, `@SkipThrottle` on `/health`.
3. Controller → service → `PrismaService`.
4. `AuditInterceptor` (global `APP_INTERCEPTOR`): after a successful POST/PUT/PATCH/DELETE, writes a `SystemLog` row (skips `/auth/system/logs` and `/company/settings/theme`).

## Data access

`PrismaService` extends `PrismaClient` with the `PrismaPg` adapter and wraps it with `$extends` for tenant scoping. Getters expose the extended client for `auth`, `employee`, `payroll`, `attendance`, `leave`, `company`, `systemLog`, `emailTemplate`; `module`, `tenantModule`, `rolePermission` are defined in the constructor. Other models (`knowledgeDocument`, `documentChunk`, `aidlcWorkflow`) are reached through the base client and are **not** auto-scoped.

## Module structure convention

`<name>.module.ts`, `<name>.controller.ts`, `<name>.service.ts`, `dto/create-<name>.dto.ts`, `dto/update-<name>.dto.ts` (`PartialType` of create). RAG and AIDLC also use a repository token (`RAG_REPOSITORY`, `AIDLC_REPOSITORY`) with Prisma implementations.

## Errors

Services throw Nest HTTP exceptions (`BadRequestException`, `NotFoundException`, `ForbiddenException`, `UnauthorizedException`, `InternalServerErrorException`). `findUniqueOrThrow(...).catch(() => { throw new NotFoundException(...) })` is the common lookup pattern. No global exception filter exists.
