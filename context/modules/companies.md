# Module: companies

> Last verified: 2026-12-14
> Sources: backend/src/companies/companies.controller.ts, backend/src/companies/companies.service.ts, frontend/packages/host/src/pages/tenant-admin/hooks/useCompanyAdmin.ts

**Keywords:** company, organization, settings, theme, branding, logo, plan, upgrade, subscription, modules, KPI, dashboard

## Backend files
`backend/src/companies/companies.controller.ts` (path prefix `company`), `companies.service.ts`. No DTOs: bodies use `@Body('field')`.

## Frontend files
`host/src/pages/tenant-admin/hooks/useCompanyAdmin.ts`, tabs `DashboardTab.tsx`, `ModulesTab.tsx`, `SettingsTab.tsx`, `ReportsTab.tsx`; theme loading in `host/src/App.tsx`.

## Data
`Company` (`themeSettings` JSON string, `subscribedModules` comma string), `TenantModule`, `Module`.

## Rules
All methods use `tenantContext.getTenantId()` explicitly (Company is not in the tenant filter). Plan logic: business-logic.md → Plans. `PATCH /company/upgrade-plan` has no UI.

## Tests
None.
