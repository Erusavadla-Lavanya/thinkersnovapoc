# Implementation decisions

> Last verified: 2026-12-15
> Sources: backend/src/auth/tenant-context.guard.ts, backend/src/auth/permissions.guard.ts, backend/package.json

Log of implementation choices and context corrections. GLOBAL AGENT appends entries here (newest last).

## 2026-12-14: Initial context build: corrections to the starting brief

- `@Roles` is enforced in `TenantContextGuard`, not `PermissionsGuard`. `PermissionsGuard` checks module subscription and `RolePermission` rows.
- The Prisma tenant filter covers exactly `Employee`, `Payroll`, `Attendance`, `Leave`, `Auth`. RAG scopes documents in its repository; AIDLC is super-admin only.
- No ESLint config exists and `npm run lint` uses `--fix`; lint is excluded from validation until a config exists.
- `/aidlc` route and sidebar entry are commented out; the backend AIDLC module is active.

## 2026-12-14: Validation command set

Backend: `npx tsc --noEmit`, `npm test`, `npx nest build`, `npx prisma validate`. Frontend: `npm run typecheck`, `npm run build`. Chosen because each exists and was run successfully on this date.

## 2026-12-15: Wiring CLAUDE.md and GLOBAL AGENT into daily use

- Root `CLAUDE.md` tells AI coding sessions to load `context/` first and follow the hard rules and checks.
- ESLint now has a config and `npm run lint` no longer uses `--fix` (`lint:fix` does). `backend:lint` is in the GLOBAL AGENT allowlist and runs after typecheck; `lint:fix`/`--fix` stay forbidden. This replaces the 2026-12-14 note that lint is excluded.
- AIDLC stays hidden (`/aidlc` route and sidebar entry commented out): the owner said it is not relevant to this project.
- The GLOBAL AGENT reviewer accepts `@Roles`/`@Public` on the controller class as covering every handler.
- The GLOBAL AGENT uses local Ollama (`ai-agent/.env`, git-ignored, no secrets).

## 2026-12-15: Production database on RDS, created by Terraform

- The owner chose Amazon RDS. Terraform creates it, so no `DATABASE_URL` secret is needed.
- It is publicly reachable (TLS and generated password) because a Lambda in a VPC would need a paid NAT gateway to reach Cognito. Accepted for the demo stage; revisit before real customer data.
