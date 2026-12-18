# Module: leave

> Last verified: 2026-12-18
> Sources: backend/src/leave/leave.controller.ts, backend/src/leave/leave.service.ts, backend/src/leave/dto/create-leave.dto.ts, frontend/packages/host/src/pages/tenant-admin/hooks/useLeaveAdmin.ts, frontend/packages/host/src/pages/EmployeeDashboard.tsx, backend/src/leave/leave.rules.ts

**Keywords:** leave, holiday, vacation, time off, sick, casual, annual, approve, reject, leave balance

## Backend files
`backend/src/leave/` controller, service, `dto/create-leave.dto.ts` (`CreateLeaveDto`).

## Frontend files
`host/src/pages/tenant-admin/LeaveTab.tsx`, `hooks/useLeaveAdmin.ts`, `organization/LeaveRequests.tsx` (approve on the dashboard), `EmployeeDashboard.tsx`.

## Data
`Leave` (tenant-filtered). Allowances per type: `Company.leaveAllowances` (defaults in `leave.rules.ts`); the balance is counted from approved leave and returned by `GET /dashboard/employee`. Company admins set the allowances on Settings.

## Rules
business-logic.md → Leave. Module gate: `leave`.

## Tests
`backend/src/dashboard/dashboard.service.spec.ts` covers `leave.rules.ts`.
