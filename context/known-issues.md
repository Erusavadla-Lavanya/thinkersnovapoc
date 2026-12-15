# Known issues

> Last verified: 2026-12-15
> Sources: backend/src/leave/leave.controller.ts, backend/src/attendance/dto/create-attendance.dto.ts, backend/prisma/schema.prisma, backend/src/attendance/attendance.service.ts, backend/src/prisma/prisma.service.ts, backend/src/rag/vector-store/vector-store.service.ts, backend/package.json, frontend/packages/host/src/App.tsx, frontend/packages/host/src/components/routing/ProtectedRoute.tsx, frontend/packages/auth/src/pages/Register.tsx, backend/src/companies/companies.service.ts, .github/workflows/deploy.yml, backend/src/leave/dto/create-leave.dto.ts, backend/.eslintrc.cjs

Each entry: ID, area, description, impact. GLOBAL AGENT appends bug entries here.

| ID | Area | Issue | Impact |
|---|---|---|---|
| KI-002 | Attendance | DTO allows `present/absent/leave/remote`; schema comment says `present/absent/late`. | Docs and code disagree on status values. |
| KI-004 | Data model | `Payroll`, `Attendance`, `Leave` have `employeeId` without a foreign key; deleting an employee leaves their rows. | Orphan records. |
| KI-005 | RAG | Vector search loads all in-scope chunks into Node and computes cosine similarity in memory (no pgvector). | Slow at scale. |
| KI-007 | Frontend tests | No test framework or tests. | UI changes are validated by type check and build only. |
| KI-008 | Frontend | employees, payroll and attendance remotes are built but never loaded by the host. | Dead code paths; duplicated screens. |
| KI-009 | Frontend | AIDLC page and sidebar entry are commented out (by request: not used in this project). | Feature hidden; backend still active. |
| KI-011 | Frontend | Register page has a simulated payment form (no payment API); it is labelled "Demo – no charge" and card details are not sent. | Paid plans are not actually billed. |
| KI-012 | Plans | `standard` and `premium` enable the same modules. | Plans indistinguishable. |
| KI-016 | API | `PATCH /company/upgrade-plan`, `POST /rag/documents/:id/archive`, and `GET /employees/:id`, `/payroll/:id`, `/attendance/:id` have no frontend caller. | Unused endpoints. |

## Resolved

| ID | Fixed on | Resolution |
|---|---|---|
| KI-001 | 2026-12-15 | `POST /leave` now uses `CreateLeaveDto` (ISO dates, `type` in annual/sick/casual, optional UUID `employeeId`). |
| KI-003 | 2026-12-15 | Admin-created attendance now requires an `employeeId` that exists in the caller's tenant (400 otherwise). |
| KI-006 | 2026-12-15 | `backend/.eslintrc.cjs` added; `npm run lint` checks only, `npm run lint:fix` rewrites. |
| KI-010 | 2026-12-15 | `console.log` calls removed from `HomeRedirect` and `AuthService.login`. |
| KI-013 | 2026-12-15 | Workflow moved to root `.github/workflows/deploy.yml`; `npm ci` runs inside `backend/` and `frontend/`. |
| KI-014 | 2026-12-15 | Cognito IDs removed from Terraform defaults, the workflow and the auth frontend fallbacks; they come from secrets / `.env`. |
| KI-015 | 2026-12-15 | Git repository initialised (`main`), root `.gitignore` excludes `.env` files. |
| KI-017 | 2026-12-15 | `redis` removed from `frontend/package.json`. |
