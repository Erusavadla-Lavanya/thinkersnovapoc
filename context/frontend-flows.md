# Frontend flows

> Last verified: 2026-12-18
> Sources: frontend/packages/host/src/App.tsx, frontend/packages/host/src/components/layout/AppSidebar.tsx, frontend/packages/host/src/pages/SuperAdmin.tsx, frontend/packages/host/src/pages/TenantAdmin.tsx, frontend/packages/host/src/pages/EmployeeDashboard.tsx, frontend/packages/host/src/pages/ai/RagAssistantPage.tsx, frontend/packages/auth/src/pages/Login.tsx, frontend/packages/auth/src/pages/Register.tsx, frontend/packages/auth/src/pages/ForgotPassword.tsx, frontend/packages/host/src/components/layout/navigation.ts, frontend/packages/host/src/pages/organization/OrganizationHome.tsx, frontend/packages/host/src/pages/organization/PeoplePages.tsx

## Signed-out

- `/login` (auth remote): email, password (show/hide), Forgot password, Keep me signed in, Sign in, link to register.
- `/register` (auth remote): company self-registration (creates a pending tenant). The page includes a payment-style form; no payment API is called (simulated).
- Forgot password: request code → enter code and new password.
- After login, `HomeRedirect` sends each role to its home route; host loads company settings to fill `hrms.modules` and applies the tenant theme (not for super_admin).

## The same menu for every role

| Menu item | Employee | Tenant admin (own company) | Super admin / HR manager (all companies) |
|---|---|---|---|
| Dashboard | own check-in, leave balance, payslips, announcements | headcount, who is in, leave requests to approve, payroll months, announcements (write) | the same over all companies |
| My Profile | full employee profile | company admin profile | platform admin profile: Personal, Platform access, Security; companies, active companies, pending approvals, platform users |
| Attendance | own history, check in/out | everyone, correct records | everyone |
| Leaves | apply, own requests | approve or reject | approve or reject |
| Payroll | own payslips | create, process, delete | create, process, delete |
| Documents | own uploads only (company documents stay on the dashboard and the profile Documents tab) | company documents and employee uploads | company documents only |
| Assets | not in the menu (shown on My Profile) | list and assign | list and assign |
| Performance | not in the menu (score shown on My Profile) | scores and reviews | scores and reviews |
| My Team | manager, direct reports, colleagues of the same department (no salary) | employees: add, edit, delete, open profile | employees: edit, delete, open profile |
| Extra section | – | Company Management: Module Subscriptions, Reports | Platform Management: Tenants, Global Modules |
| Help | AI HR Assistant | AI HR Assistant | AI HR Assistant |
| Settings | account | name, theme, working hours, leave, holidays | account |

- Admin pages: `organization/OrganizationHome.tsx`, `organization/PeoplePages.tsx`, `TenantAdmin.tsx` (Attendance, Leaves, Payroll, My Team, Modules, Settings, Reports), `SuperAdmin.tsx` (tenants, module approval). System Settings & Logs is hidden.
- Employee pages: `EmployeeDashboard.tsx` and `employee/InfoPages.tsx`.
- "Add New Employee" is hidden for a super admin, who belongs to no company.

## All roles

`/ai-assistant` (`RagAssistantPage`): ask questions; admins also upload, reindex and delete documents. Archive is supported by the API but has no button.

## Hidden / unused

- `/aidlc` page and its sidebar entry are commented out.
- employees/payroll/attendance remote apps are never shown by the host.
