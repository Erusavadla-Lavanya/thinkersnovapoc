# Module: profile

> Last verified: 2026-12-18
> Sources: backend/src/profile/profile.controller.ts, backend/src/profile/profile.service.ts, backend/src/profile/profile.rules.ts, backend/src/profile/dto/profile.dto.ts, backend/src/prisma/prisma.service.ts, frontend/packages/host/src/pages/profile/ProfilePage.tsx, frontend/packages/host/src/pages/profile/RoleTabs.tsx, frontend/packages/host/src/pages/profile/fields.ts, backend/src/profile/sensitive-data.service.ts, frontend/packages/host/src/pages/profile/SensitiveCard.tsx, frontend/packages/host/src/pages/profile/MyDocuments.tsx

**Keywords:** profile, my profile, personal details, emergency contact, address, photo, reporting manager, team, completion

## What it does
"My Profile" for every role, with different content per role. Admins also open and edit an employee's profile from My Team, Assets and Documents. A super admin always gets the platform admin profile on My Profile, even when linked to an employee record.

| Role | Tabs | Headline numbers |
|---|---|---|
| employee | Personal, Employment (read-only), Emergency, Address, Documents, Assets, Organization, Security | the 8 cards of the design: leave balance, attendance, assets, pending requests, notifications, documents, learning progress, performance score |
| tenant_admin | Personal, Company, Access, Security | employees, admins, leave to review, active modules |
| super_admin | Personal, Platform access, Security | companies, active, pending approvals, users |

## Backend files
`backend/src/profile/`: controller, service, `profile.rules.ts` (completion per role, weekday, attendance and leave counting), `dto/profile.dto.ts`, `sensitive-data.*` (PAN, Aadhaar and personal documents, AES-256-GCM, every opening logged).

## Frontend files
`host/src/pages/profile/`: `ProfilePage` (the open tab is in the URL: `/profile?tab=documents`), `ProfileCard`, `QuickOverview`, `ProfileStats`, `RoleTabs`, `SectionCard` + `FieldGrid` (view/edit card), `AddressTab`, `AssetsTab`, `ExtraCards` (company documents), `SensitiveCard`, `MyDocuments`, `metrics.ts` (leave, learning and performance cards), `SecurityTab`, `IdCard` (printable, with QR code), `SetupChecklist` (opened from "N fields remaining"), `ProfileDialog`, `fields.ts`, `photo.ts`, `qr.ts` (small QR encoder, no library), `hooks/useProfile.ts`. `AccountSettings.tsx` is the `/settings` page. Routes `/profile`, `/company/employees/:employeeId/profile` and `/admin/employees/:employeeId/profile`.

## Data
`UserProfile` (one per `Auth`, tenant-filtered, cascade delete). Kept apart from `Employee` because every employee can list `GET /employees`. Department, designation and joining date stay on `Employee`.

## Rules
- HR-managed fields (birth date, gender, nationality, all employment fields, manager) exist only in `UpdateEmployeeProfileDto`; an employee sending them has them stripped.
- The manager must be in the same company and not the employee.
- Salary is never selected. A super admin may open and edit profiles but gets no PAN, Aadhaar or personal documents (403).
- Photos are resized in the browser to 256 px and stored as a data URL (max 80,000 characters; JPEG, PNG, WebP).
- Password change uses the existing emailed-code endpoints.
- Documents come from `GET /rag/documents` (uploaded by the company admin on the AI HR Assistant page), only those shared with employees.
- An admin enters `yearlyLeaveDays`, `learningProgress` (%), `performanceScore` (0 to 5) and `assets` (`[{ name, serial }]`, max 30) on the employee's profile. Until then the cards show a dash, never sample numbers.
- The headline leave balance = `yearlyLeaveDays` minus approved leave days in the financial year (April to March). Without an allowance the card shows "Leave Taken".
- Leave per type, expected check-out, next holiday and announcements come from the company settings (modules/companies.md).
- PAN and Aadhaar are stored encrypted and sent masked; `identity/reveal` returns the full number and writes a `SystemLog` row. Without `DATA_ENCRYPTION_KEY` these features answer 503.

## Tests
`profile.service.spec.ts`.
