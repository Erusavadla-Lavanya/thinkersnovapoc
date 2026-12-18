# Database schema

> Last verified: 2026-12-18
> Sources: backend/prisma/schema.prisma, backend/prisma.config.ts, backend/prisma/seed.ts, backend/prisma/migrations/migration_lock.toml, backend/src/prisma/prisma.service.ts, backend/prisma/sample-data.ts

Provider: PostgreSQL. ORM: Prisma 7 (`prisma-client-js` generator). Connection URL comes from `DATABASE_URL` via `prisma.config.ts` (the schema's datasource has no `url`).

## Models

| Model | Key fields | Tenant-scoped by Prisma filter | Relations / constraints |
|---|---|---|---|
| `Company` (the tenant) | `name`, `domain` (unique), `isActive`, `status` (`pending`/`active`), `email`, `subscribedModules` (comma string, default `attendance,payroll,leave`), `themeSettings` (JSON string; may carry `plan`), `workdayEnd`, `leaveAllowances`, `holidays` (Json) | No (it *is* the tenant) | has many `Employee`, `Auth`, `TenantModule` |
| `Auth` (user profile) | `email` (unique), `cognitoSub` (unique, nullable), `role` (`super_admin`/`tenant_admin`/`employee`), `tenantId` (null for super_admin), `employeeId` (super admin only: record shown as their My Profile), `lastLoginAt` | **Yes** | `company` → Company, cascade delete |
| `Employee` | `employeeCode` (unique), `firstName`, `lastName`, `email` (unique), `department`, `designation`, `monthlySalary` (nullable), `monthlyDeductions` (default 0), `joinedAt`, `tenantId` | **Yes** | `company` → Company, cascade delete |
| `UserProfile` | `authId` (unique), `tenantId`, personal, contact, address, emergency and employment fields, `photo`, `officeLocation`, `assets` (Json), `yearlyLeaveDays`, `performanceScore`, `learningProgress`, `managerId`, `panEncrypted`, `aadhaarEncrypted` | **Yes** | `auth` → Auth, cascade delete; `manager` → Employee, set null |
| `Payroll` | `employeeId`, `period`, `grossAmount`, `deductions`, `netAmount`, `status` (`draft`/`processed`/`paid`), `tenantId` | **Yes** | no FK relation declared to Employee |
| `Attendance` | `employeeId`, `checkIn`, `checkOut`, `status`, `notes`, `tenantId` | **Yes** | no FK relation declared |
| `Leave` | `employeeId`, `startDate`, `endDate`, `status` (`pending`/`approved`/`rejected`), `type` (`annual`/`sick`/`casual`/`optional`), `tenantId` | **Yes** | no FK relation declared |
| `Announcement` | `tenantId`, `title`, `text`, `tag`, `createdBy` | **Yes** | – |
| `EmployeeDocument` | personal files of an employee, encrypted (modules/profile.md) | **Yes** | `auth` → Auth, cascade delete |
| `AuthToken` | created by `20261217120000_design_screens`; **not used by any code** | No | `auth` → Auth, cascade delete |
| `SystemLog` | `action`, `details`, `userId`, `tenantId` (nullable) | No | – |
| `EmailTemplate` | `name` (unique), `subject`, `body` | No (platform-wide) | – |
| `Module` | `name` (unique), `remoteUrl`, `bundleName`, `exposedModule` | No (catalogue) | has many `TenantModule`, `RolePermission` |
| `TenantModule` | `tenantId`, `moduleId`, `status` (`active`/`pending`) | No | `@@unique([tenantId, moduleId])`, cascade from Company and Module |
| `RolePermission` | `role`, `permission` (`read`/`write`/`admin`), `moduleId` | No | `@@unique([role, permission, moduleId])` |
| `KnowledgeDocument` | `tenantId` (null = platform-wide), `title`, `category`, `content`, `version`, `status`, `allowedRoles` (String[]), `uploadedBy`, `errorMessage` | No (scoped manually in RAG repository) | `@@index([tenantId])`, has many `DocumentChunk` |
| `DocumentChunk` | `id` (set by app), `documentId`, `tenantId`, `category`, `version`, `allowedRoles`, `chunkIndex`, `content`, `embedding` (Float[]) | No (scoped manually) | `@@index([tenantId])`, `@@index([documentId])`, cascade from document |
| `AidlcWorkflow` | `title`, `requirement`, `requestedBy`, `status`, `steps` (Json), `approvedBy`, `approvedAt` | No | – |

All models use `id String @id @default(uuid())` (except `DocumentChunk`, whose id is assigned in code) and most have `createdAt`/`updatedAt`.

String "enums" are plain `String` columns; allowed values are enforced in DTOs or services, not by the database.

## Migrations (`backend/prisma/migrations/`)

1. `20261213235832_init`
2. `20261214061327_salary_rag_aidlc_persistence`
3. `20261215120000_user_profile`
4. `20261216120000_profile_hr_metrics`
5. `20261217120000_design_screens`
6. `20261217180000_super_admin_employee_link`

Commands: `npx prisma migrate dev` (local, creates and applies), `npx prisma migrate deploy` (apply existing), `npx prisma generate`. GLOBAL AGENT may only run `prisma migrate dev --create-only`, `prisma validate`, `prisma format`.

## Seed (`backend/prisma/seed.ts`, run with `npx prisma db seed`)

Upserts reference data only, deletes nothing:
- `Module` rows: auth, employees, payroll, attendance, leave.
- `RolePermission` rows.
- `EmailTemplate` rows (from `backend/src/mail/templates.ts`): `tenant_invitation`, `tenant_registration_received`, `tenant_approved`, `employee_welcome`, `leave_request_submitted`, `leave_status_update`.
- Optional super admin from `SEED_SUPER_ADMIN_EMAIL`/`SEED_SUPER_ADMIN_PASSWORD` (creates or updates the Cognito user, upserts `Auth`). Skipped when unset.

## Sample data (`backend/prisma/sample-data.ts`)

`npm run sample-data` (backend) fills the dashboard and profile of swathi.reddy@aithinkers.com in a local database and brings its dates up to date when run again. It refuses any database that is not on this computer, replaces only rows of that sample company and creates no Cognito login. `npm run sample-data -- <email>` also links that super admin to the sample employee.

## Rules for schema changes

- A new tenant-owned model needs a `tenantId String` column **and** its model name added to `tenantScopedModels` in `prisma.service.ts`, plus a getter so services use the extended client.
- Prefer additive, nullable or defaulted columns; never drop or rename columns without approval.
