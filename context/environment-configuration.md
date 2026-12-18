# Environment configuration (names only)

> Last verified: 2026-12-18
> Sources: backend/.env.example, frontend/packages/host/.env.example, frontend/packages/host/webpack.config.js, frontend/packages/employees/webpack.config.js, backend/src/main.ts, backend/src/auth/cognito.service.ts, backend/src/ai/ai.service.ts, backend/src/payroll/payroll.scheduler.ts, backend/prisma/seed.ts, backend/src/common/crypto.util.ts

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
| DATA_ENCRYPTION_KEY | PAN, Aadhaar and personal documents (32 random bytes, base64; keep a safe copy) | no (those features answer 503) |
| REDIS_URL | `RedisService` | no (memory fallback) |
| PAYROLL_CRON | `PayrollScheduler` | no |
| RATE_LIMIT_PER_MINUTE | `ThrottlerModule` default limit (300) | no |
| SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE, MAIL_FROM | `MailService` (nodemailer) | no (email disabled) |
| PORTAL_URL | Link in emails (fallback FRONTEND_URL) | no |
| TRUST_PROXY | `main.ts` Express `trust proxy` hops (Lambda: 2) | no locally; set behind proxies |
| AI_API_KEY, AI_BASE_URL, AI_CHAT_MODEL, AI_EMBEDDING_MODEL | `AiService` | no (deterministic fallback) |
| SEED_SUPER_ADMIN_EMAIL, SEED_SUPER_ADMIN_PASSWORD | `prisma/seed.ts` | no |

## Frontend host (`frontend/packages/host/.env`, template `.env.example`)

COGNITO_DOMAIN, COGNITO_REGION, COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID, API_URL, HOST_URL. The auth package reads the same file. There are no hard-coded Cognito fallbacks: Google sign-in shows a configuration error if the Cognito values are missing.

## CI secrets (GitHub)

AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, COGNITO_CLIENT_ID, COGNITO_DOMAIN, COGNITO_USER_POOL_ID, optional RUN_SEED, SEED_SUPER_ADMIN_EMAIL, SEED_SUPER_ADMIN_PASSWORD. The production DATABASE_URL comes from Terraform (RDS), not from a secret. Build-time remote URLs (shell environment): AUTH_URL, EMPLOYEES_URL, PAYROLL_URL, ATTENDANCE_URL, PUBLIC_PATH.

## GLOBAL AGENT (`ai-agent/.env`, template `ai-agent/.env.example`)

AGENT_AI_BASE_URL, AGENT_AI_API_KEY, AGENT_AI_MODEL.
