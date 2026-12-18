# API reference

> Last verified: 2026-12-18
> Sources: backend/src/auth/platform-overview.service.ts, backend/src/auth/auth.controller.ts, backend/src/companies/companies.controller.ts, backend/src/employees/employees.controller.ts, backend/src/payroll/payroll.controller.ts, backend/src/attendance/attendance.controller.ts, backend/src/leave/leave.controller.ts, backend/src/rag/rag.controller.ts, backend/src/aidlc/aidlc.controller.ts, backend/src/health/health.controller.ts, frontend/packages/host/src/utils/api.ts, backend/src/dashboard/dashboard.controller.ts, backend/src/profile/profile.controller.ts, backend/src/profile/sensitive-data.controller.ts, backend/src/companies/workplace.controller.ts

All paths are under `/api`.

**Health:** `GET /health` (public, not rate limited) returns `{ status: "ok", database: "up", responseTimeMs }`, or 503 `{ status: "error", database: "down" }`.

**Rate limits** (per client IP, per minute; 429 when exceeded): default `RATE_LIMIT_PER_MINUTE` (300); `/auth/login`, `/auth/oauth-login` 10; `/auth/refresh` 30; `/auth/forgot-password`, `/auth/reset-password`, `/auth/register` 5; `POST /rag/query` 20.

 "Any signed-in" means no `@Roles` decorator (guards still require a valid token and an `Auth` row). Module gate = `PermissionsGuard` subscription + `RolePermission` check.

## Auth (`auth.controller.ts`)

| Method | Path | Access | Body | Frontend caller |
|---|---|---|---|---|
| POST | /auth/login | Public | `LoginDto { email, password }` | auth/src/services/auth.service.ts |
| POST | /auth/oauth-login | Public | `{ idToken?, email? }` | auth.service.ts |
| POST | /auth/logout | Public | – (uses token + refresh cookie) | auth.service.ts |
| POST | /auth/refresh | Public | `RefreshTokenDto { refreshToken? }` (cookie preferred) | host/src/utils/api.ts |
| POST | /auth/forgot-password | Public | `ForgotPasswordDto { email }` | auth.service.ts |
| POST | /auth/reset-password | Public | `ResetPasswordDto { email, code(min 4), newPassword(min 8) }` | auth.service.ts |
| GET | /auth/me | Any signed-in | – | auth.service.ts |
| POST | /auth/register | Public | `RegisterTenantDto { companyName, domain, adminEmail, subscriptionPlan?, password?(min 8) }` | auth.service.ts (Register page) |
| POST | /auth/register-tenant | super_admin | `RegisterTenantDto` | host/src/pages/SuperAdmin.tsx |
| PATCH | /auth/tenants/:id/toggle | super_admin | `{ isActive }` | SuperAdmin.tsx |
| PATCH | /auth/tenants/:tenantId/modules/:moduleId/toggle-status | super_admin | – | SuperAdmin.tsx |
| GET | /auth/platform/overview | super_admin | – (read-only: totals, pending approvals, module usage, plans, companies per month, latest companies and sign-ups) | **not called** (page removed) |
| GET | /auth/tenants | super_admin | – | SuperAdmin.tsx |
| GET | /auth/system/logs | super_admin | – | SuperAdmin.tsx |
| GET | /auth/system/templates | super_admin | – | SuperAdmin.tsx |
| PATCH | /auth/system/templates/:id | super_admin | `{ subject, body }` | SuperAdmin.tsx |

## Company (`companies.controller.ts`, path prefix `company`)

| Method | Path | Access | Body / query | Frontend caller |
|---|---|---|---|---|
| GET | /company/settings/theme | Public | `?domain=` optional | host/src/App.tsx, hooks/useCompanyAdmin.ts |
| GET | /company/settings | tenant_admin, employee | – | App.tsx, useCompanyAdmin.ts |
| PATCH | /company/settings | tenant_admin | `{ name }` | useCompanyAdmin.ts |
| PATCH | /company/settings/theme | tenant_admin | `{ primary, secondary, fontFamily, logoUrl }` | useCompanyAdmin.ts |
| PATCH | /company/modules | tenant_admin | `{ modules }` (comma string) | useCompanyAdmin.ts |
| PATCH | /company/upgrade-plan | tenant_admin | `{ plan: basic\|standard\|premium }` | **not called** |
| GET | /company/kpis | tenant_admin | – | useCompanyAdmin.ts |

| GET | /company/policy | tenant_admin | – (end of workday, leave allowances, holidays) | tenant-admin/hooks/useWorkplace.ts |
| PATCH | /company/policy | tenant_admin | `UpdatePolicyDto` | useWorkplace.ts |
| POST | /company/announcements | tenant_admin (own company), super_admin (every active company) | `CreateAnnouncementDto { title, text, tag }` | organization/AnnouncementForm.tsx |
| DELETE | /company/announcements/:id | same; a super admin removes the copies in all companies | – | organization/OrganizationHome.tsx |

## Profile (`profile.controller.ts`, `sensitive-data.controller.ts`)

| Method | Path | Roles | Body | Frontend caller |
|---|---|---|---|---|
| GET, PATCH | /profile/me | all three | `UpdateMyProfileDto` (HR-managed fields are stripped) | profile/hooks/useProfile.ts |
| GET, PATCH | /profile/employees/:id | tenant_admin, super_admin (no PAN/Aadhaar) | `UpdateEmployeeProfileDto` | useProfile.ts, organization/ReviewForm.tsx |
| POST | /profile/me/identity/reveal | employee | `RevealDto { field }` | profile/SensitiveCard.tsx |
| GET, POST | /profile/me/documents | employee | `UploadDocumentDto` (body limit 5 MB) | profile/hooks/usePersonalDocuments.ts |
| GET, DELETE | /profile/me/documents/:documentId | employee | – | usePersonalDocuments.ts |
| POST | /profile/employees/:id/identity/reveal | tenant_admin | `RevealDto` | SensitiveCard.tsx |
| GET | /profile/employees/:id/documents, /profile/employees/:id/documents/:documentId | tenant_admin | – | usePersonalDocuments.ts |

## Employees (module gate: employees)

An `employee` gets directory columns only: never salary, deductions or any other pay data.

| Method | Path | Roles | Body | Frontend caller |
|---|---|---|---|---|
| POST | /employees | tenant_admin, super_admin | `CreateEmployeeDto { employeeCode(min 2), firstName, lastName, email, department?, designation?, monthlySalary?, monthlyDeductions?, password?(min 8) }` | hooks/useEmployeesAdmin.ts |
| GET | /employees | all three | – | useEmployeesAdmin.ts, employees/src/App.tsx |
| GET | /employees/:id (UUID) | all three | – | **not called** |
| PATCH | /employees/:id | tenant_admin, super_admin | `UpdateEmployeeDto` (partial) | useEmployeesAdmin.ts |
| DELETE | /employees/:id | tenant_admin, super_admin | – | useEmployeesAdmin.ts |

## Payroll (module gate: payroll)

| Method | Path | Roles | Body | Frontend caller |
|---|---|---|---|---|
| POST | /payroll | tenant_admin, super_admin | `CreatePayrollDto { employeeId(UUID), period(date), grossAmount, deductions, netAmount, status: draft\|processed\|paid }` | hooks/usePayrollAdmin.ts |
| GET | /payroll | all three (employee: own only) | – | usePayrollAdmin.ts, EmployeeDashboard.tsx, payroll/src/App.tsx |
| GET | /payroll/:id | all three (employee: own only, else 404) | – | **not called** |
| PATCH | /payroll/:id | tenant_admin, super_admin | `UpdatePayrollDto` | usePayrollAdmin.ts |
| DELETE | /payroll/:id | tenant_admin, super_admin | – | usePayrollAdmin.ts |

## Attendance (module gate: attendance)

| Method | Path | Roles | Body | Frontend caller |
|---|---|---|---|---|
| POST | /attendance | all three | `CreateAttendanceDto { employeeId?(UUID), checkIn(date), checkOut?, status: present\|absent\|leave\|remote, notes? }` (employee: omitted, own id from login; admin: required, must be in tenant) | useAttendanceAdmin.ts, EmployeeDashboard.tsx |
| GET | /attendance | all three (employee: own only) | – | useAttendanceAdmin.ts, EmployeeDashboard.tsx, attendance/src/App.tsx |
| GET | /attendance/:id | all three | – | **not called** |
| PATCH | /attendance/:id | all three (employee: own only) | `UpdateAttendanceDto` | useAttendanceAdmin.ts |
| POST | /attendance/:id/checkout | all three (employee: own only) | – | useAttendanceAdmin.ts, EmployeeDashboard.tsx |
| DELETE | /attendance/:id | tenant_admin, super_admin | – | useAttendanceAdmin.ts |

## Leave (module gate: leave)

| Method | Path | Roles | Body | Frontend caller |
|---|---|---|---|---|
| POST | /leave | all three | `CreateLeaveDto { startDate, endDate (ISO dates), type?: annual\|sick\|casual\|optional, employeeId? (UUID) }` | useLeaveAdmin.ts, EmployeeDashboard.tsx |
| GET | /leave | all three (employee: own only) | – | useLeaveAdmin.ts, EmployeeDashboard.tsx |
| PATCH | /leave/:id/status | tenant_admin, super_admin | `{ status: pending\|approved\|rejected }` | useLeaveAdmin.ts |

## Dashboard (`dashboard.controller.ts`)

`?self=1` works on every route: see authorization-and-tenancy.md → Own profile of a super admin.

| Method | Path | Roles | Body | Frontend caller |
|---|---|---|---|---|
| GET | /dashboard/employee | employee (own data only); super_admin with `?self=1` | – | components/layout/useEmployeeOverview.ts |
| GET | /dashboard/organization | tenant_admin (own company), super_admin (all companies) | – | organization/OrganizationHome.tsx |
| GET | /dashboard/people | tenant_admin (own company), super_admin (all companies) | – (assets, scores, manager and number of uploaded documents per employee) | organization/PeoplePages.tsx |

## RAG (`rag.controller.ts`)

| Method | Path | Roles | Body | Frontend caller |
|---|---|---|---|---|
| POST | /rag/documents | tenant_admin, super_admin | `{ title, category, content, allowedRoles? }` | pages/ai/RagAssistantPage.tsx |
| GET | /rag/documents | Any signed-in (filtered by tenant and role) | – | RagAssistantPage.tsx |
| POST | /rag/documents/:id/reindex | tenant_admin, super_admin | – | RagAssistantPage.tsx |
| POST | /rag/documents/:id/archive | tenant_admin, super_admin | – | **not called** |
| DELETE | /rag/documents/:id | tenant_admin, super_admin | – | RagAssistantPage.tsx |
| POST | /rag/query | Any signed-in | `{ question }` | RagAssistantPage.tsx |

## AIDLC (`aidlc.controller.ts`)

| Method | Path | Access | Frontend caller |
|---|---|---|---|
| GET | /aidlc/agents | Any signed-in | pages/ai/AidlcDashboardPage.tsx (page commented out) |
| GET | /aidlc/workflows | super_admin (checked in service) | AidlcDashboardPage.tsx |
| POST | /aidlc/workflows | super_admin (checked in service); body `{ title, requirement }` | AidlcDashboardPage.tsx |
| POST | /aidlc/workflows/:id/approve | super_admin (checked in service) | AidlcDashboardPage.tsx |
