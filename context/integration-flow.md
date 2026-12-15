# Integration flow: UI → API → database

> Last verified: 2026-12-15
> Sources: frontend/packages/host/src/pages/tenant-admin/hooks/useEmployeesAdmin.ts, frontend/packages/host/src/utils/api.ts, backend/src/employees/employees.controller.ts, backend/src/employees/employees.service.ts, backend/src/prisma/prisma.service.ts

Worked example: a tenant admin adds an employee.

1. **Component** `EmployeesTab.tsx` submits the form → hook `useEmployeesAdmin.ts`.
2. **API client** `apiRequest('/employees', { method: 'POST', body })` adds the Bearer token, sends with credentials to `${API_URL}/employees`.
3. **Middleware** `TenantMiddleware` opens the tenant store.
4. **Guards** `CognitoAuthGuard` (token) → `TenantContextGuard` (loads `Auth`, sets tenant, checks `@Roles('tenant_admin','super_admin')`) → `PermissionsGuard` (employees module subscribed, role has `write`).
5. **Pipe** `ValidationPipe` validates `CreateEmployeeDto`, strips unknown fields.
6. **Controller** `EmployeesController.create` → **service** `EmployeesService.create`.
7. **Database** `prisma.employee.create` (tenant filter injects `tenantId`), Cognito user provisioned, `prisma.auth.create`.
8. **Interceptor** `AuditInterceptor` writes `SystemLog { action: 'POST /api/employees' }`.
9. **Mail** `MailService.notify('employee_welcome', …)` sends the welcome email (non-blocking locally, awaited on Lambda; never fails the request).
10. **Response** JSON employee (plus `temporaryPassword` if generated) → hook refreshes the list.

When tracing a bug, follow the same chain in order: component → hook → `apiRequest` path/method → controller decorator and DTO → service → Prisma query (and whether the model is tenant-filtered).
