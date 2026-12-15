# Module: leave

> Last verified: 2026-12-14
> Sources: backend/src/leave/leave.controller.ts, backend/src/leave/leave.service.ts, frontend/packages/host/src/pages/tenant-admin/hooks/useLeaveAdmin.ts, frontend/packages/host/src/pages/EmployeeDashboard.tsx

**Keywords:** leave, holiday, vacation, time off, sick, casual, annual, approve, reject, leave balance

## Backend files
`backend/src/leave/` controller, service. **No DTO folder** (KI-001).

## Frontend files
`host/src/pages/tenant-admin/LeaveTab.tsx`, `hooks/useLeaveAdmin.ts`, `EmployeeDashboard.tsx`.

## Data
`Leave` (tenant-filtered). No leave-balance or entitlement model exists; a balance feature needs a schema change.

## Rules
business-logic.md → Leave. Module gate: `leave`.

## Tests
None.
