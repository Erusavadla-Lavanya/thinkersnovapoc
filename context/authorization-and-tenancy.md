# Authorization and tenant isolation

> Last verified: 2026-12-18
> Sources: backend/src/auth/tenant-context.guard.ts, backend/src/auth/permissions.guard.ts, backend/src/auth/auth.service.ts, backend/src/auth/roles.decorator.ts, backend/src/auth/permissions.decorator.ts, backend/src/auth/public.decorator.ts, backend/src/prisma/prisma.service.ts, backend/src/prisma/tenant.context.ts, backend/src/prisma/tenant.middleware.ts, backend/prisma/seed.ts, backend/src/employees/employees.service.ts, backend/src/profile/profile.service.ts

## Decorators

- `@Public()` (`IS_PUBLIC_KEY`): route needs no token.
- `@Roles(...roles)` (`ROLES_KEY`): enforced in **`TenantContextGuard`**.
- `@Permissions(...perms)` (`PERMISSIONS_KEY`): enforced in `TenantContextGuard` against `AuthService.getPermissions(role)`. No controller currently uses it.

## What each role may see

| Data | super_admin | tenant_admin | employee |
|---|---|---|---|
| Employees, attendance, leave, payroll, assets, scores | all companies | own company | own records; colleagues only as directory entries |
| Salary | all companies | own company | own payslips |
| Employee profile | read and edit | read and edit, own company | own; HR-managed fields are read-only |
| PAN, Aadhaar, personal documents | **never** | own company (every opening is logged) | own |
| Announcements | write to all companies | write to own company | read |
| Tenants, module approval | yes | no | no |

## Role permission strings (`AuthService.getPermissions`)

| Role | Permissions |
|---|---|
| super_admin | tenant:read, tenant:write, module:write, system:read, system:write |
| tenant_admin | employee:read/write, payroll:read/write, attendance:read/write, leave:read/write, module:read/write, settings:write |
| employee | employee:read, attendance:read/write, leave:read/write, payroll:read |

These are returned to the frontend in `user.permissions`.

## Module gate (`PermissionsGuard`)

For paths starting `/employees`, `/payroll`, `/attendance`, `/leave` (after stripping `/api`):
1. `super_admin` → allowed.
2. Look up `Module` by name → 403 if missing.
3. Require a `TenantModule` row for (tenant, module) → 403 if missing. Status `pending` blocks employees only.
4. Load `RolePermission` rows for (role, module). Required permission: `read` for GET, `write` for POST/PUT/PATCH/DELETE. `admin` satisfies everything; `write` satisfies `read`.

Covered by `permissions.guard.spec.ts`.

## Tenant isolation

1. `TenantMiddleware` runs every request inside an AsyncLocalStorage store (`tenantId = null`).
2. `TenantContextGuard` sets `tenantId` from the user's `Auth.tenantId` (null for super_admin).
3. `PrismaService` `$extends` hook, for models **`Employee`, `Payroll`, `Attendance`, `Leave`, `Auth`, `UserProfile`, `EmployeeDocument`, `Announcement`** when `tenantId` is set:
   - reads (`findFirst*`, `findMany`, `findUnique*`, `count`, `aggregate`, `groupBy`): adds `where.tenantId`;
   - `create`/`createMany`: overwrites `data.tenantId`;
   - `update*`/`upsert`/`delete*`: adds `where.tenantId` (and sets it on upsert create/update).
4. When `tenantId` is null (super_admin, public routes, cron job), **no filter is applied**: queries see all tenants.

### Own profile of a super admin (`?self=1`)

`TenantContextGuard`: when a super_admin adds `?self=1`, the request continues as the employee in `Auth.employeeId`, with that employee's role, permissions and tenant. Without a valid link it fails with 404 and never falls back to unfiltered super admin access. Audit entries keep the super admin's name. Other roles: the parameter is ignored. Front end: `ownRequest` in `utils/api.ts`. Tests: `tenant-context.guard.spec.ts`.

### Not covered by the filter (scoped manually or platform-wide)

`Company` (services use `tenantContext.getTenantId()` explicitly), `TenantModule`, `RolePermission`, `Module`, `SystemLog`, `EmailTemplate`, `KnowledgeDocument`/`DocumentChunk` (RAG repository applies `TenantScope`), `AidlcWorkflow` (super_admin only).

### Raw SQL

`EmployeesService` uses `$queryRaw` to check email/code uniqueness platform-wide, deliberately bypassing the filter. Raw queries are never tenant-filtered.

## Rules for changes

- New tenant-owned model → add to `tenantScopedModels` and expose via the extended client.
- Never accept `tenantId` from a request body.
- Employee-role endpoints must resolve the employee by `user.email` and restrict to their own `employeeId` (pattern in payroll, attendance, leave services).
- When an admin passes an `employeeId`, verify it with a tenant-scoped lookup (pattern in `LeaveService.create`).
