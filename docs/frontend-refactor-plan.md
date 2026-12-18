# Front-end refactor plan: thin pages

> Covers review item 05 (oversized page files) and the remaining structural gaps.
> **Status: `EmployeeDashboard.tsx` was split into sections on 17 Dec 2026 (data logic still in the page); the rest is planned, not started.** On 18 Dec 2026 the limits were still passed by `App.tsx` (394), `SuperAdmin.tsx` (296), `EmployeesTab.tsx` (255) and `RagAssistantPage.tsx` (254). The working code was deliberately not changed when this plan was written. Do it as small refactor commits that change no behaviour, each verified with `npm run typecheck`, `npm run build` and a manual check in the browser.

## Size rule

From [`context/coding-standards.md`](../context/coding-standards.md): pages aim for **≤ 250 lines**, components and hooks for **≤ 200 lines**. A page composes sections; logic lives in hooks, and markup sections live in components.

## Files over the limit (15 Dec 2026)

| File | Lines | Plan |
|---|---|---|
| `host/src/pages/EmployeeDashboard.tsx` | 577 | Split as below |
| `host/src/App.tsx` | 445 | Split as below |
| `host/src/pages/SuperAdmin.tsx` | 296 | Move data loading and actions into `pages/super-admin/hooks/useSuperAdmin.ts` |
| `host/src/pages/ai/RagAssistantPage.tsx` | 254 | Extract `AskPanel` and `KnowledgeBasePanel` components |

### `EmployeeDashboard.tsx` → `pages/employee/`

| New file | Takes over (current lines) |
|---|---|
| `hooks/useEmployeeAttendance.ts` | attendance state, `fetchAttendance`, `handleCheckIn`, `handleCheckOut` (27–29, 58–74, 115–152) |
| `hooks/useEmployeeLeave.ts` | leave state, `fetchLeaves`, `handleApplyLeave` (32–35, 75–83, 153–180) |
| `hooks/useEmployeePayroll.ts` | payroll state, `fetchPayrolls`, show/hide amounts (38, 84–114, 181) |
| `sections/EmployeeHome.tsx` | hero, KPI cards, quick actions, announcements, account (252–454) |
| `sections/EmployeeAttendance.tsx` | attendance history (455–505) |
| `sections/EmployeeLeave.tsx` | apply form and applications (506–567) |
| `sections/EmployeePayroll.tsx` | payslips (568–end) |
| `EmployeeDashboard.tsx` | picks the section by route and passes the hooks' data: about 60 lines |

### `App.tsx`

| New file | Takes over |
|---|---|
| `theme/tenantTheme.ts` | `LEGACY_THEME_DEFAULTS`, `parseThemeSettings`, `applyTenantTheme` (lines 20–85) |
| `routing/routes.tsx` | the route table (lines 252–431), grouped by role |
| `components/layout/MainLayout.tsx` | `MainLayout` (lines 92–250) |
| `App.tsx` | providers + router: about 30 lines |

## Other structural clean-ups (need a decision first)

| Item | Why it needs a decision |
|---|---|
| Remove the unused remotes `frontend/packages/employees`, `payroll`, `attendance` (KI-008) | They are built and deployed but never loaded. Kept on purpose for now. |
| Switch `MemoryRouter` to `BrowserRouter` | Gives real URLs, bookmarks and a working back button, but changes navigation behaviour and needs a CloudFront rule to serve `index.html` for all paths. |

## Order of work

1. `App.tsx`: extract the theme functions (pure functions, lowest risk).
2. Employee hooks, one at a time.
3. Employee sections.
4. Route table and `MainLayout`.
5. `SuperAdmin` hook and `RagAssistantPage` panels.

After each step: type check, build, sign in as each role and click through the affected pages, then commit.
