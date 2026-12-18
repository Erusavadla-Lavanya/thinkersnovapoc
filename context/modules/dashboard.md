# Module: dashboard

> Last verified: 2026-12-18
> Sources: backend/src/dashboard/dashboard.controller.ts, backend/src/dashboard/dashboard.service.ts, backend/src/leave/leave.rules.ts, frontend/packages/host/src/components/layout/useEmployeeOverview.ts, frontend/packages/host/src/pages/employee/sections/EmployeeHome.tsx, frontend/packages/host/src/pages/employee/InfoPages.tsx, backend/src/dashboard/organization.service.ts, frontend/packages/host/src/pages/organization/OrganizationHome.tsx, frontend/packages/host/src/pages/organization/PeoplePages.tsx

**Keywords:** employee dashboard, home, announcements, assets, leave balance, my team, my profile, sidebar, header

## Backend files
`backend/src/dashboard/`:
- `GET /dashboard/employee` (`dashboard.service.ts`): the signed-in employee's name, photo, office, expected check-out, leave balance, assets, performance, manager, direct reports and newest announcements. Salary is never selected.
- `GET /dashboard/organization` (`organization.service.ts`): headcount, checked in, on leave, pending leave (4 newest), payroll months, number of assets, announcements. Company of a tenant admin, all companies of a super admin.
- `GET /dashboard/people`: assets, scores, learning progress, manager and number of uploaded documents per employee; never the files.

## Frontend files
Employee: `useEmployeeOverview` (called once in `App.tsx`) feeds the header, sidebar, `employee/sections/EmployeeHome.tsx` and `InfoPages.tsx`. Admins: `pages/organization/` (`OrganizationHome`, `LeaveRequests`, `AnnouncementForm`, `PeoplePages`, `PeopleTable`, `ReviewForm`). Shared: `employee/sections/AttendanceHero.tsx`, `HomePanels.tsx`, `Announcements.tsx`.

## Data
`UserProfile`, `Company.workdayEnd`, `Company.leaveAllowances`, `Announcement`, `Attendance`, `Leave`, `Payroll`.

## Gaps
- No screen to link a super admin to an employee record (`Auth.employeeId`); without it My Profile shows the platform admin profile.

## Tests
`dashboard.service.spec.ts`, `organization.service.spec.ts`.
