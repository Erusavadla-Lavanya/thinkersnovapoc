# Frontend architecture

> Last verified: 2026-12-15
> Sources: frontend/package.json, frontend/tsconfig.base.json, frontend/packages/host/webpack.config.js, frontend/packages/auth/webpack.config.js, frontend/packages/host/src/App.tsx, frontend/packages/host/src/utils/api.ts, frontend/packages/host/src/components/routing/ProtectedRoute.tsx, frontend/packages/host/src/components/ui/index.tsx, frontend/packages/auth/src/services/auth.service.ts

## Workspaces (`frontend/packages/*`)

| Package | Port | Role |
|---|---|---|
| `@hrms/host` | 3000 | Shell app: routing, layout, every business page |
| `@hrms/auth` | 3001 | Remote exposing `./App` (login, register, forgot password) |
| `@hrms/employees` | 3002 | Remote exposing `./App`; **not loaded by host** |
| `@hrms/payroll` | 3003 | Remote exposing `./App`; **not loaded by host** |
| `@hrms/attendance` | 3004 | Remote exposing `./App`; **not loaded by host** |

Root scripts: `npm run dev` (all five via `concurrently`), `npm run build`, `npm run typecheck` (each runs `tsc --noEmit`).

## Module Federation

- Host declares remotes `auth`, `employees`, `payroll`, `attendance` (URLs from `AUTH_URL`, `EMPLOYEES_URL`, `PAYROLL_URL`, `ATTENDANCE_URL` or `http://localhost:300X/`).
- Host imports only `auth/App`: `lazy(() => import('auth/App'))` for `/login` and `/register`.
- `react` and `react-dom` are shared singletons.
- `remotes.d.ts` declares the remote module types.

## Build-time configuration

Host `webpack.config.js` reads `frontend/packages/host/.env` and injects `process.env.COGNITO_DOMAIN`, `COGNITO_REGION`, `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`, `API_URL` via `DefinePlugin`. The three business remotes inject only `API_URL`.

## Routing (host `App.tsx`)

Public: `/login`, `/register`, `/403`, `/unauthorized`. Protected (via `ProtectedRoute allowedRoles=[…] module=…`):

| Path | Roles | Module gate | Page |
|---|---|---|---|
| `/admin/dashboard` | super_admin | – | `PlatformOverview` (`pages/super-admin/`) |
| `/admin/tenants`, `/admin/modules` | super_admin | – | `SuperAdmin` |
| `/admin/system` | super_admin | – | `SuperAdmin`, **commented out** (by request) |
| `/admin/employees`, `/admin/attendance`, `/admin/leave`, `/admin/payroll` | super_admin | – | `TenantAdmin` |
| `/company/dashboard`, `/company/employees`, `/company/modules`, `/company/settings`, `/company/reports` | tenant_admin | – | `TenantAdmin` |
| `/company/attendance`, `/company/leave`, `/company/payroll` | tenant_admin | attendance / leave / payroll | `TenantAdmin` |
| `/employee/home` | employee | – | `EmployeeDashboard` |
| `/employee/attendance`, `/employee/leave`, `/employee/payroll` | employee | attendance / leave / payroll | `EmployeeDashboard` |
| `/ai-assistant` | all three | – | `RagAssistantPage` |
| `/aidlc` | super_admin | – | `AidlcDashboardPage`, **commented out** (not used in this project) |

`ProtectedRoute` reads `sessionStorage['hrms.user']` for role and `sessionStorage['hrms.modules']` for the module gate. These are UI gates only; the backend enforces access.

## State and data

- No state library. Pages use `useState`/`useEffect`; tenant-admin data lives in hooks under `pages/tenant-admin/hooks/` (`useEmployeesAdmin`, `usePayrollAdmin`, `useAttendanceAdmin`, `useLeaveAdmin`, `useCompanyAdmin`).
- **API client:** `host/src/utils/api.ts` → `apiRequest(path, options)`. Base URL `process.env.API_URL || 'http://localhost:4000/api'`; adds `Authorization: Bearer <hrms.accessToken>`; `credentials: 'include'`; on 401 (non-`/auth/` paths) calls `/auth/refresh` once, retries, and dispatches `hrms:auth-logout` if still 401; throws `Error(message)` on non-OK.
- **Auth client:** `auth/src/services/auth.service.ts` (`login`, `register`, `logout`, `me`, `forgotPassword`, `resetPassword`, `oauthLogin`, Amplify configuration).
- **Remotes:** each of employees/payroll/attendance has its own small `src/api.ts` (`apiGet`), no refresh logic.
- **sessionStorage keys:** `hrms.user`, `hrms.accessToken`, `hrms.idToken`, `hrms.modules`, `hrms.loggedOut`, `hrms.rememberEmail`.

## UI system

Tailwind with design classes in `host/src/styles.css` (`hrms-card`, `hrms-input`, `hrms-btn-primary`, `hrms-btn-secondary`, `hrms-pill`, `hrms-icon-tile`). Shared components in `host/src/components/ui/index.tsx`: `TONES`, `Pill`, `statusTone`, `StatusPill`, `StatCard`, `Panel`, `PageHeader`, `Banner`, `tableCls`. Layout: `components/layout/AppHeader.tsx`, `AppSidebar.tsx`. Icons: `lucide-react`.
