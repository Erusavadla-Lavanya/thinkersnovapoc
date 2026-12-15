# Coding standards (observed)

> Last verified: 2026-12-15
> Sources: backend/src/employees/employees.controller.ts, backend/src/employees/employees.service.ts, backend/src/employees/dto/create-employee.dto.ts, backend/src/payroll/payroll.service.ts, frontend/packages/host/src/pages/tenant-admin/hooks/useEmployeesAdmin.ts, frontend/packages/host/src/components/ui/index.tsx, backend/tsconfig.json, frontend/tsconfig.base.json

## Backend

- One folder per module: `x.module.ts`, `x.controller.ts`, `x.service.ts`, `dto/create-x.dto.ts`, `dto/update-x.dto.ts` (`PartialType`). Register the module in `app.module.ts`.
- Controllers are thin: decorators + one service call. Every non-public handler has `@Roles(...)`.
- IDs: `@Param('id', ParseUUIDPipe)` for UUID routes.
- DTO fields use `!`/`?` with class-validator decorators on the same line (e.g. `@IsString() @MinLength(2) employeeCode!: string;`).
- Services inject `PrismaService` and throw Nest HTTP exceptions; lookups use `findUniqueOrThrow(...).catch(() => { throw new NotFoundException(...) })`.
- Employee-role scoping: resolve the employee by `user.email`, filter by `employeeId`.
- When creating tenant-scoped rows, pass `tenantId: ''` with the comment `// Set dynamically by Prisma extension`.
- Important state changes write `SystemLog` (`action` in UPPER_SNAKE_CASE).
- TypeScript `strict: true`; `any` is common for `req.user` (existing pattern, not to be spread further).
- Tests: `*.spec.ts` beside the source file.

## Frontend

- React function components, TypeScript, Tailwind utility classes plus `hrms-*` classes.
- Data fetching in hooks (`pages/<area>/hooks/use<Thing>.ts`) using `apiRequest` from `utils/api.ts`; never call `fetch` directly in host pages.
- Handle loading, error and empty states.
- Reuse `components/ui` (`StatCard`, `Panel`, `PageHeader`, `StatusPill`, `Banner`, `tableCls`) and `lucide-react` icons.
- New protected pages go through `ProtectedRoute` in `App.tsx` and an entry in `AppSidebar.tsx`.
- Type check must pass: `npm run typecheck`.

## File size and structure

- Pages aim for **≤ 250 lines**, components and hooks for **≤ 200 lines**, services for **≤ 400 lines**. Over the limit: split it (logic into hooks or services, sections into components). Existing exceptions and the plan: `docs/frontend-refactor-plan.md`.
- One responsibility per file. Back-end code goes in `backend/src/<feature>/`; front-end code goes in `components/layout`, `components/ui`, `pages/<area>/` or `pages/<area>/hooks/`.
- Do not move or rename folders during a feature: structure changes are separate, planned commits (the structure map is in the root `README.md`).

## General

- Minimal, focused changes. No new libraries without approval. No new state library, CSS framework or backend framework.
- Comments explain *why*, briefly.
