# Frontend flows

> Last verified: 2026-12-15
> Sources: frontend/packages/host/src/pages/super-admin/PlatformOverview.tsx, frontend/packages/host/src/App.tsx, frontend/packages/host/src/components/layout/AppSidebar.tsx, frontend/packages/host/src/pages/SuperAdmin.tsx, frontend/packages/host/src/pages/TenantAdmin.tsx, frontend/packages/host/src/pages/EmployeeDashboard.tsx, frontend/packages/host/src/pages/ai/RagAssistantPage.tsx, frontend/packages/auth/src/pages/Login.tsx, frontend/packages/auth/src/pages/Register.tsx, frontend/packages/auth/src/pages/ForgotPassword.tsx

## Signed-out

- `/login` (auth remote): email, password (show/hide), Forgot password, Keep me signed in, Sign in, link to register.
- `/register` (auth remote): company self-registration (creates a pending tenant). The page includes a payment-style form; no payment API is called (simulated).
- Forgot password: request code → enter code and new password.
- After login, `HomeRedirect` sends each role to its home route; host loads company settings to fill `hrms.modules` and applies the tenant theme (not for super_admin).

## Super admin (sidebar: Dashboard, Tenants, Global Modules; System Settings & Logs hidden)

- `/admin/dashboard` → `pages/super-admin/PlatformOverview.tsx` (same layout as the employee dashboard design): hero with platform status (`GET /health`) and Register Tenant; KPI cards (companies, employees, users, pending approvals → Tenants); Quick Actions (Register Tenant opens the form via `location.state.openRegister`); companies added per month (column chart with table view); Subscriptions (module usage and plans as labelled mini bars, colours from `OverviewWidgets.SERIES_COLORS`); Latest Companies list; Recent Sign-ups cards. Data from `GET /auth/platform/overview`. Plans for companies created by a super admin are estimated from active modules (the plan is not stored).
- `/admin/tenants` → `SuperAdmin.tsx`:

- Tenants table with activate/suspend; register a tenant; per-tenant module approval toggles; stats cards.
- System: audit logs, email template editing.
- `/admin/employees|attendance|leave|payroll` reuse the `TenantAdmin` page.

## Tenant admin (`TenantAdmin.tsx` tabs)

Dashboard (KPIs), Employees (CRUD), Attendance, Leave (approve/reject), Payroll (create/edit/delete), Modules, Settings (name, theme), Reports. Data via the `pages/tenant-admin/hooks/*` hooks. Attendance, Leave and Payroll routes require the module in `hrms.modules`.

## Employee (`EmployeeDashboard.tsx`)

Home, Attendance (check-in/out), Leave (apply, history), Payroll (own payslips in `pages/employee/PayrollTab.tsx`).

## All roles

`/ai-assistant` (`RagAssistantPage`): ask questions; admins also upload, reindex and delete documents. Archive is supported by the API but has no button.

## Hidden / unused

- `/aidlc` page and its sidebar entry are commented out.
- employees/payroll/attendance remote apps are never shown by the host.
