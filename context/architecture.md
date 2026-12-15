# Architecture

> Last verified: 2026-12-15
> Sources: backend/src/main.ts, backend/src/app.module.ts, backend/src/auth/auth.module.ts, backend/src/prisma/prisma.service.ts, frontend/packages/host/webpack.config.js, deploy/terraform/main.tf

```
Browser
  └─ host app (React, port 3000) ── lazy-loads ──► auth remote (port 3001) via Module Federation
        │  fetch + Bearer token (sessionStorage) + cookies
        ▼
NestJS API  /api  (port 4000)
  helmet (security headers), optional TRUST_PROXY hops
  TenantMiddleware (AsyncLocalStorage, every route)
  → ThrottlerGuard → CognitoAuthGuard → TenantContextGuard → PermissionsGuard   (global APP_GUARDs)
  → Controller → Service → PrismaService (tenant-filtered client)
  → AuditInterceptor writes SystemLog for POST/PUT/PATCH/DELETE
        │
        ├─► PostgreSQL (Prisma 7, adapter-pg)
        ├─► AWS Cognito (passwords, tokens)
        ├─► Redis (optional: user cache, token blacklist; in-memory fallback)
        ├─► SMTP (optional, MailModule: nodemailer; templates in EmailTemplate)
        └─► AI provider (optional, OpenAI-compatible; deterministic fallback)
```

## Key properties

- **Multi-tenancy:** shared database, row-level `tenantId`. Scoping is enforced by a Prisma `$extends` query hook for five models (see authorization-and-tenancy.md).
- **Identity:** Cognito owns passwords. PostgreSQL `Auth` rows own role and tenant. Token claims are never trusted for role.
- **Frontend composition:** the host owns all business pages. Only the `auth` remote is loaded at runtime.
- **Production topology:** one CloudFront distribution serves the S3 frontend and forwards `/api/*` to API Gateway → Lambda (container image). Same-origin, so CORS is not needed in production.
- **Rate limiting:** `@nestjs/throttler`, `RATE_LIMIT_PER_MINUTE` per client IP (default 300); stricter `@Throttle()` on sign-in, password reset, registration and AI endpoints.
- **Health:** `GET /api/health` (public) for load balancers and the super admin dashboard.
- **Background job:** `PayrollScheduler` cron creates monthly draft payroll.
