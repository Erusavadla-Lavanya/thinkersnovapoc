# Known issues

> Last verified: 2026-12-14
> Sources: backend/src/leave/leave.controller.ts, backend/src/attendance/dto/create-attendance.dto.ts, backend/prisma/schema.prisma, backend/src/attendance/attendance.service.ts, backend/src/prisma/prisma.service.ts, backend/src/rag/vector-store/vector-store.service.ts, backend/package.json, frontend/packages/host/src/App.tsx, frontend/packages/host/src/components/routing/ProtectedRoute.tsx, frontend/packages/auth/src/pages/Register.tsx, backend/src/companies/companies.service.ts, backend/.github/workflows/deploy.yml

Each entry: ID, area, description, impact. GLOBAL AGENT appends bug entries here.

| ID | Area | Issue | Impact |
|---|---|---|---|
| KI-001 | Leave API | `POST /leave` takes `@Body() dto: any`; no DTO, so `ValidationPipe` does not validate or strip fields. The service validates dates and type manually. | Unknown fields reach the service. |
| KI-002 | Attendance | DTO allows `present/absent/leave/remote`; schema comment says `present/absent/late`. | Docs and code disagree on status values. |
| KI-003 | Attendance | When an admin creates attendance, `employeeId` is not checked against the tenant (leave does check). The row gets the admin's `tenantId`. | Orphan or mismatched rows possible. |
| KI-004 | Data model | `Payroll`, `Attendance`, `Leave` have `employeeId` without a foreign key; deleting an employee leaves their rows. | Orphan records. |
| KI-005 | RAG | Vector search loads all in-scope chunks into Node and computes cosine similarity in memory (no pgvector). | Slow at scale. |
| KI-006 | Backend lint | `lint` script exists, no ESLint config, and it uses `--fix`. | Lint cannot be used as a check. |
| KI-007 | Frontend tests | No test framework or tests. | UI changes are validated by type check and build only. |
| KI-008 | Frontend | employees, payroll and attendance remotes are built but never loaded by the host. | Dead code paths; duplicated screens. |
| KI-009 | Frontend | AIDLC page and sidebar entry are commented out (by request). | Feature hidden; backend still active. |
| KI-010 | Frontend | `HomeRedirect` logs the stored user object with `console.log`. | Noise in browser console. |
| KI-011 | Frontend | Register page contains a simulated payment form; no payment API exists. | Misleading UX. |
| KI-012 | Plans | `standard` and `premium` enable the same modules. | Plans indistinguishable. |
| KI-013 | CI | `deploy.yml` lives in `backend/.github` and `frontend/.github` (identical); GitHub will not run either; root `npm ci` has no root `package.json`. | No automated deploy. |
| KI-014 | Infra | Terraform `variables.tf` has default values for Cognito identifiers. | Environment-specific values in code. |
| KI-015 | Repo | Not a git repository. | No change history or rollback. |
| KI-016 | API | `PATCH /company/upgrade-plan`, `POST /rag/documents/:id/archive`, and `GET /employees/:id`, `/payroll/:id`, `/attendance/:id` have no frontend caller. | Unused endpoints. |
| KI-017 | Frontend deps | `frontend/package.json` lists `redis`; no frontend code imports it. | Unneeded dependency. |
