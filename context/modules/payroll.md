# Module: payroll

> Last verified: 2026-12-14
> Sources: backend/src/payroll/payroll.controller.ts, backend/src/payroll/payroll.service.ts, backend/src/payroll/payroll.scheduler.ts, backend/src/payroll/dto/create-payroll.dto.ts, frontend/packages/host/src/pages/tenant-admin/hooks/usePayrollAdmin.ts, frontend/packages/host/src/pages/employee/PayrollTab.tsx

**Keywords:** payroll, salary, payslip, pay, gross, net, deductions, period, cron

## Backend files
`backend/src/payroll/` controller, service (`findAll`, `findOneForUser`), `payroll.scheduler.ts` (cron), DTOs.

## Frontend files
`host/src/pages/tenant-admin/PayrollTab.tsx`, `hooks/usePayrollAdmin.ts`, `host/src/pages/employee/PayrollTab.tsx`, `EmployeeDashboard.tsx`; unused remote `frontend/packages/payroll/src/App.tsx`.

## Data
`Payroll` (tenant-filtered); reads `Employee.monthlySalary` / `monthlyDeductions`.

## Rules
Cron creates monthly drafts for active tenants (business-logic.md → Payroll). Employees see only their own records; others' ids return 404. Module gate: `payroll`.

## Tests
None.
