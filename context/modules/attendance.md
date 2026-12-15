# Module: attendance

> Last verified: 2026-12-15
> Sources: backend/src/attendance/attendance.controller.ts, backend/src/attendance/attendance.service.ts, backend/src/attendance/dto/create-attendance.dto.ts, backend/src/attendance/attendance.service.spec.ts, frontend/packages/host/src/pages/tenant-admin/hooks/useAttendanceAdmin.ts, frontend/packages/host/src/pages/EmployeeDashboard.tsx

**Keywords:** attendance, check in, check-in, check out, checkout, present, absent, remote, timesheet

## Backend files
`backend/src/attendance/` controller, service, DTOs.

## Frontend files
`host/src/pages/tenant-admin/AttendanceTab.tsx`, `hooks/useAttendanceAdmin.ts`, `EmployeeDashboard.tsx`; unused remote `frontend/packages/attendance/src/App.tsx`.

## Data
`Attendance` (tenant-filtered).

## Rules
Employees: own records only, ownership checked on update and checkout. Delete is admin-only. Admin-created records must use an `employeeId` from the caller's tenant. Known issue KI-002. Module gate: `attendance`.

## Tests
`attendance.service.spec.ts`: employee self check-in without `employeeId`, admin must send a tenant employee id.
