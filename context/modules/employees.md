# Module: employees

> Last verified: 2026-12-15
> Sources: backend/src/employees/employees.controller.ts, backend/src/employees/employees.service.ts, backend/src/employees/dto/create-employee.dto.ts, frontend/packages/host/src/pages/tenant-admin/hooks/useEmployeesAdmin.ts, frontend/packages/host/src/pages/tenant-admin/EmployeesTab.tsx

**Keywords:** employee, staff, directory, profile, hire, department, designation, salary, employee code

## Backend files
`backend/src/employees/` controller, service, `dto/create-employee.dto.ts`, `dto/update-employee.dto.ts`.

## Frontend files
`host/src/pages/tenant-admin/EmployeesTab.tsx`, `hooks/useEmployeesAdmin.ts`; unused remote `frontend/packages/employees/src/App.tsx`.

## Data
`Employee` (tenant-filtered) and its `Auth` row (same email); Cognito user.

## Rules
Email and code unique platform-wide; create/update/delete keep Employee, Auth, Cognito and Redis in step (business-logic.md → Employees). Module gate: `employees`. On create, the employee gets the `employee_welcome` email (modules/mail.md).

## Tests
None.
