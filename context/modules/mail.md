# Module: mail

> Last verified: 2026-12-15
> Sources: backend/src/mail/mail.service.ts, backend/src/mail/templates.ts, backend/prisma/seed.ts, backend/src/mail/mail.module.ts, backend/src/mail/mail.service.spec.ts, backend/src/auth/tenants.service.ts, backend/src/employees/employees.service.ts, backend/src/leave/leave.service.ts

**Keywords:** email, mail, smtp, notification, invite, welcome, nodemailer, gmail, app password

## Backend files
`backend/src/mail/` global `MailModule` exporting `MailService` (nodemailer).

## Configuration
`SMTP_HOST`, `SMTP_PORT` (587 STARTTLS, 465 TLS), `SMTP_USER`, `SMTP_PASS`, optional `SMTP_SECURE`, `MAIL_FROM`, `PORTAL_URL` (fallback `FRONTEND_URL`, then `http://localhost:3000`). Without host/user/pass, sending is disabled (warning at startup).

## Emails
| Template | When | To |
|---|---|---|
| `tenant_invitation` | Super admin creates a tenant | Tenant admin (email + temporary password) |
| `tenant_registration_received` | Public self-registration | Tenant admin |
| `tenant_approved` | Pending self-registered tenant activated | Tenant admins |
| `employee_welcome` | Employee created | Employee (portal name, link, email, temporary password if generated) |
| `leave_request_submitted` | Employee applies for leave | Tenant admins of that company |
| `leave_status_update` | Leave approved or rejected | Employee |

Templates come from the `EmailTemplate` row with that name, else the defaults in `src/mail/templates.ts` (also used by the seed, which only creates missing rows). The portal name (`<Company> HRMS`) and link are appended when a stored template lacks the link. HTML part is generated from the text with values escaped.

## Rules
Services call `notify()`: it does not wait for the mail server locally (Gmail takes seconds) but awaits on Lambda (`AWS_LAMBDA_FUNCTION_NAME` set). `sendTemplate` never throws: failures are logged and never block the business action. The SMTP transport is pooled, and the sign-in is verified once at startup (`SMTP sign-in OK` / `failed`). Never log message bodies (they can contain temporary passwords).

## Tests
`mail.service.spec.ts`: disabled mode, rendering with portal link, stored template footer, SMTP failure, leave emails.
