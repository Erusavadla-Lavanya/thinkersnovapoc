# Module: companies

> Last verified: 2026-12-18
> Sources: backend/src/companies/companies.controller.ts, backend/src/companies/companies.service.ts, frontend/packages/host/src/pages/tenant-admin/hooks/useCompanyAdmin.ts, backend/src/companies/workplace.service.ts, backend/src/companies/workplace.controller.ts

**Keywords:** company, organization, settings, theme, branding, logo, plan, upgrade, subscription, modules, KPI, dashboard

## Backend files
`backend/src/companies/companies.controller.ts` (path prefix `company`), `companies.service.ts` (no DTOs: bodies use `@Body('field')`); `workplace.controller.ts`, `workplace.service.ts`, `dto/workplace.dto.ts` (working hours, leave allowances, holidays, announcements).

## Frontend files
`host/src/pages/tenant-admin/hooks/useCompanyAdmin.ts`, tabs `ModulesTab.tsx`, `SettingsTab.tsx`, `WorkplaceSettings.tsx` (`hooks/useWorkplace.ts`), `ReportsTab.tsx`; theme loading in `host/src/App.tsx`.

## Data
`Company` (`themeSettings` JSON string, `subscribedModules` comma string), `TenantModule`, `Module`.

## Rules
All methods use `tenantContext.getTenantId()` explicitly (Company is not in the tenant filter). Plan logic: business-logic.md → Plans. `PATCH /company/upgrade-plan` has no UI.

## Tests
`workplace.service.spec.ts`.
