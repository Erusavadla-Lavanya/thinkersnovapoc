# Implementation decisions

> Last verified: 2026-12-14
> Sources: backend/src/auth/tenant-context.guard.ts, backend/src/auth/permissions.guard.ts, backend/package.json

Log of implementation choices and context corrections. GLOBAL AGENT appends entries here (newest last).

## 2026-12-14: Initial context build: corrections to the starting brief

- `@Roles` is enforced in `TenantContextGuard`, not `PermissionsGuard`. `PermissionsGuard` checks module subscription and `RolePermission` rows.
- The Prisma tenant filter covers exactly `Employee`, `Payroll`, `Attendance`, `Leave`, `Auth`. RAG scopes documents in its repository; AIDLC is super-admin only.
- No ESLint config exists and `npm run lint` uses `--fix`; lint is excluded from validation until a config exists.
- `/aidlc` route and sidebar entry are commented out; the backend AIDLC module is active.

## 2026-12-14: Validation command set

Backend: `npx tsc --noEmit`, `npm test`, `npx nest build`, `npx prisma validate`. Frontend: `npm run typecheck`, `npm run build`. Chosen because each exists and was run successfully on this date.
