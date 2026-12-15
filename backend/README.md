# HRMS Backend API

NestJS 10 + Prisma 7 (PostgreSQL) API for the HRMS. Runs on port `4000` under the `/api` prefix.

## Setup

```bash
cp .env.example .env        # DATABASE_URL, Cognito IDs; optional AI_* and SMTP_* settings
npm install
npx prisma migrate deploy   # apply committed migrations
npx prisma generate
npx prisma db seed          # modules, permissions, email templates, optional super admin
npm run start:dev           # GET http://localhost:4000/api/health -> {"status":"ok"}
```

## Checks

`npm test` · `npm run lint` · `npx tsc --noEmit` · `npm run build`

## Layout

One folder per feature in `src/` (controller, service, DTOs, module): `auth`, `employees`, `attendance`, `leave`, `payroll`, `companies`, `rag`, `ai`, `aidlc`, `mail`, `health`, `prisma`.

## More

- Project overview, structure map and full setup: [../README.md](../README.md)
- API reference with every route, role and rate limit: [../context/api-reference.md](../context/api-reference.md)
- Settings (names only): [../context/environment-configuration.md](../context/environment-configuration.md)
