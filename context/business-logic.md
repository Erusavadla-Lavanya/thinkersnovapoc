# Business logic

> Last verified: 2026-12-18
> Sources: backend/src/employees/employees.service.ts, backend/src/payroll/payroll.service.ts, backend/src/payroll/payroll.scheduler.ts, backend/src/attendance/attendance.service.ts, backend/src/leave/leave.service.ts, backend/src/companies/companies.service.ts, backend/src/auth/tenants.service.ts, backend/src/leave/leave.rules.ts, backend/src/companies/workplace.service.ts

## Tenants

- **Super-admin registration** (`POST /auth/register-tenant`): company created `isActive: true, status: active`; plan default `premium`; `TenantModule` rows created per plan; admin `Auth` (tenant_admin) and Cognito user provisioned; `SystemLog` written.
- **Self-registration** (`POST /auth/register`): plan default `basic`; password required; company created `isActive: false, status: pending` until a super admin activates it.
- **Toggle** (`PATCH /auth/tenants/:id/toggle`): activating sets `status: active`; deactivating blocks all of the tenant's users at `TenantContextGuard`. Logs `TENANT_REACTIVATED`/`TENANT_SUSPENDED`.
- **Module approval** (`PATCH .../modules/:moduleId/toggle-status`): flips `TenantModule.status` between `active` and `pending`.

## Plans (`CompaniesService.upgradePlan`)

| Plan | Modules |
|---|---|
| basic | attendance, leave |
| standard | attendance, leave, payroll |
| premium | attendance, leave, payroll |

`auth` and `employees` are always active. Downgrade sets removed modules to `pending` immediately. Upgrade keeps already-active modules; newly added ones become `pending` until a super admin approves. Plan is stored inside `Company.themeSettings` JSON as `plan`. Logs `TENANT_PLAN_CHANGE_REQUEST`.

## Employees

- Create: email lowercased; email and `employeeCode` must be unique **platform-wide** (raw SQL check across tenants and `Auth`); creates `Employee`, provisions Cognito user (given password or generated temporary one), creates `Auth` (role employee), caches in Redis. Response includes `temporaryPassword` only when generated. Then sends the `employee_welcome` email (portal name, link, sign-in email and password line) through `MailService.notify`; the Cognito invite email is suppressed (`MessageAction: 'SUPPRESS'`).
- List and detail: an `employee` receives directory columns only (no salary); a super admin also gets the company name.
- Update: email change checked for uniqueness, changed in Cognito first, then `Employee` and `Auth`; password changes go to Cognito.
- Delete: deletes `Auth` (best effort), Cognito user (best effort), Redis cache, then `Employee`. Payroll, attendance and leave rows are not deleted (no FK).

## Payroll

- `PayrollScheduler` cron (`PAYROLL_CRON`, default `0 0 1 * * *` = daily 01:00 server time): for each **active** company, for each employee with `monthlySalary`, creates one `draft` payroll for the first day of the current month if none exists. `netAmount = max(0, monthlySalary - monthlyDeductions)`.
- Employees see only their own payroll; `GET /payroll/:id` for someone else's record returns 404 (not 403).

## Attendance

- Employee check-in forces `employeeId` to their own record; update and checkout check ownership (403 otherwise).
- `POST /attendance/:id/checkout` sets `checkOut = now`.
- DTO statuses: `present`, `absent`, `leave`, `remote`.

## Leave

- Dates must parse and `endDate >= startDate`; type in `annual` (shown as "Earned")/`sick`/`casual`/`optional` (default `annual`); always created `pending`.
- Employees: own `employeeId` forced. Admins: `employeeId` must exist in their tenant.
- Status change validated, logged as `LEAVE_STATUS_UPDATE`.
- Balance: allowance per type (`Company.leaveAllowances`, or the defaults) minus approved days of the financial year, April to March. `UserProfile.yearlyLeaveDays` replaces the total on the "Leave Balance" card.

## Announcements

A tenant admin writes to their own company. A super admin writes one copy to every active company; the copies are shown once on their dashboard and deleted together.

## Profiles

See modules/profile.md.

## KPIs (`GET /company/kpis`)

`employeeCount`, `activeTodayCount` (attendance with `checkIn >= today 00:00`), `totalPayrollBudget` (sum of all payroll `netAmount` for the tenant, all periods), `subscribedModules`.

## Theme

Stored as a JSON string in `Company.themeSettings` (`primary`, `secondary`, `fontFamily`, `logoUrl`, optional `plan`). Public `GET /company/settings/theme?domain=` returns it, or defaults.

Frontend: `applyTenantTheme()` in `frontend/packages/host/src/App.tsx` reads `themeSettings` from the signed-in user's own company (`GET /company/settings`, allowed for `tenant_admin` and `employee`), falling back to the public domain lookup. It runs on login, on page load and on window focus. `host/src/theme.ts` turns the primary colour into CSS variables (`--primary`, `--primary-rgb`, `--secondary-rgb`, `--brand-50` … `--brand-950`). `frontend/tailwind.preset.js` maps the `primary`, `secondary`, `brand-*` and `blue-*` utilities onto those variables, so the tenant admin's chosen colour recolours every accent for all of that company's users. Super admins and signed-out screens always use the defaults in `styles.css`.
