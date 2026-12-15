# Environment configuration (names only)

> Last verified: 2026-12-14
> Sources: backend/.env.example, frontend/packages/host/.env.example, frontend/packages/host/webpack.config.js, frontend/packages/employees/webpack.config.js, backend/src/main.ts, backend/src/auth/cognito.service.ts, backend/src/ai/ai.service.ts, backend/src/payroll/payroll.scheduler.ts, backend/prisma/seed.ts

Values are never recorded here.

## Backend (`backend/.env`, template `backend/.env.example`)

| Name | Used by | Required |
|---|---|---|
| DATABASE_URL | `prisma.config.ts`, `PrismaService` | yes |
| PORT | `main.ts` (default 4000) | no |
| NODE_ENV | CORS, cookie `secure` | no |
| FRONTEND_URL, CORS_ORIGINS | CORS | no |
| COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID, COGNITO_REGION | `CognitoService`, seed | yes for login |
| AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY | AWS SDK default credential chain (admin Cognito calls) | local dev only |
| REDIS_URL | `RedisService` | no (memory fallback) |
| PAYROLL_CRON | `PayrollScheduler` | no |
| AI_API_KEY, AI_BASE_URL, AI_CHAT_MODEL, AI_EMBEDDING_MODEL | `AiService` | no (deterministic fallback) |
| SEED_SUPER_ADMIN_EMAIL, SEED_SUPER_ADMIN_PASSWORD | `prisma/seed.ts` | no |

## Frontend host (`frontend/packages/host/.env`, template `.env.example`)

COGNITO_DOMAIN, COGNITO_REGION, COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID, API_URL, HOST_URL. Build-time remote URLs (shell environment): AUTH_URL, EMPLOYEES_URL, PAYROLL_URL, ATTENDANCE_URL, PUBLIC_PATH.

## GLOBAL AGENT (`ai-agent/.env`, template `ai-agent/.env.example`)

AGENT_AI_BASE_URL, AGENT_AI_API_KEY, AGENT_AI_MODEL.
