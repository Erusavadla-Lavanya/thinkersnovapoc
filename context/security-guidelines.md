# Security guidelines

> Last verified: 2026-12-18
> Sources: backend/src/main.ts, backend/src/auth/auth.service.ts, backend/src/auth/tenant-context.guard.ts, backend/src/prisma/prisma.service.ts, backend/.env.example, deploy/Dockerfile.backend, backend/src/app.module.ts, backend/src/common/crypto.util.ts

1. **Secrets:** never read, print, log or send the contents of `.env` files. `backend/.env` holds real cloud credentials and the database URL. Use `.env.example` for names.
2. **Passwords:** only in Cognito. Never store or log them. Only echo a generated temporary password once.
3. **Roles:** come only from the `Auth` table. Never trust role or tenant from a token claim or request body.
4. **Tenant isolation:** see authorization-and-tenancy.md. Never accept `tenantId` from clients. Raw SQL bypasses the tenant filter.
5. **Cookies:** httpOnly, `secure` in production, `sameSite: lax`; refresh cookie scoped to `/api/auth`.
6. **CORS:** only localhost ports in non-production plus `FRONTEND_URL`/`CORS_ORIGINS`. Do not use `*` with credentials.
7. **Validation:** every new endpoint uses a DTO class with class-validator decorators (global pipe strips unknown fields only for typed DTOs).
8. **Enumeration:** keep "same response" behaviour (forgot-password, payroll 404 for others' records).
9. **Docker:** the image build removes `.env` (`RUN rm -f .env`). Keep it that way.
10. **AI:** user text sent to the AI provider must not include secrets; RAG filters chunks by tenant and `allowedRoles` before building prompts.
11. **Rate limiting and headers:** keep the global `ThrottlerGuard` and `helmet`. New unauthenticated endpoints that send email or touch Cognito get a strict `@Throttle`. Behind proxies, `TRUST_PROXY` must match the hop count, or all clients share one limit.
12. **No hard-coded environment IDs:** Cognito pool/client IDs and domains come from env or secrets, never from code defaults.
13. **Identity data:** PAN, Aadhaar and personal documents are stored encrypted (`common/crypto.util.ts`), sent masked, opened only by the employee or their own company admin, and every opening is logged.
14. **Destructive operations** (data deletion, applying migrations, deploys, Cognito/AWS changes) need explicit human approval.
