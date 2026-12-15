# Module: auth

> Last verified: 2026-12-15
> Sources: backend/src/auth/platform-overview.service.ts, backend/src/auth/auth.controller.ts, backend/src/auth/auth.service.ts, backend/src/auth/tenants.service.ts, backend/src/auth/cognito.service.ts, backend/src/auth/redis.service.ts, backend/src/auth/cognito-auth.guard.ts, backend/src/auth/tenant-context.guard.ts, backend/src/auth/permissions.guard.ts, backend/src/auth/audit.interceptor.ts

**Keywords:** login, logout, password, sign in, cognito, token, session, tenant, super admin, register, suspend, email template, system log, audit

## Backend files
`backend/src/auth/`: `auth.controller.ts`, `auth.service.ts` (login, refresh, logout, permissions), `tenants.service.ts` (tenant registration, toggles, logs, templates), `cognito.service.ts` (all Cognito calls), `redis.service.ts` (cache/blacklist with memory fallback), guards (`cognito-auth.guard.ts`, `tenant-context.guard.ts`, `permissions.guard.ts` + spec), decorators (`public`, `roles`, `permissions`), `audit.interceptor.ts`, `password.util.ts`, `dto/`.

## Frontend files
`frontend/packages/auth/src/` (Login, Register, ForgotPassword, `services/auth.service.ts`, `session.ts`), `frontend/packages/host/src/utils/api.ts` (refresh), `host/src/pages/SuperAdmin.tsx` and `pages/super-admin/*` (tenants, logs, templates, `PlatformOverview.tsx` dashboard).

Backend also has `platform-overview.service.ts` (`PlatformOverviewService`): read-only `GET /auth/platform/overview` for the super admin dashboard, tested in `platform-overview.service.spec.ts`.

## Data
`Auth`, `Company`, `TenantModule`, `SystemLog`, `EmailTemplate`.

## Endpoints
See api-reference.md → Auth. Flows: authentication-flow.md, authorization-and-tenancy.md, business-logic.md → Tenants.

## Tests
`permissions.guard.spec.ts`.
