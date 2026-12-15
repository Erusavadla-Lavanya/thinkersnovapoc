# Authentication flow

> Last verified: 2026-12-15
> Sources: backend/src/auth/auth.controller.ts, backend/src/auth/auth.service.ts, backend/src/auth/cognito.service.ts, backend/src/auth/cognito-auth.guard.ts, backend/src/auth/redis.service.ts, frontend/packages/auth/src/services/auth.service.ts, frontend/packages/host/src/utils/api.ts

## Principles

- **Passwords live only in AWS Cognito.** PostgreSQL never stores them.
- **Role and tenant come only from PostgreSQL `Auth`.** Token attributes (e.g. `custom:role`) are never trusted.
- Users exist only after provisioning: tenant registration (admin), employee creation (employee), or the seed (super admin). `AdminCreateUser` uses `MessageAction: SUPPRESS` (no Cognito invitation email), then `AdminSetUserPassword` sets a permanent password. A generated password is shown once to the admin, who shares it; the user can change it with "Forgot password".

## Email + password login

1. Login page → `POST /api/auth/login { email, password }`.
2. `CognitoService.signInWithPassword` (Cognito `InitiateAuth` USER_PASSWORD_AUTH). Unsupported challenges → 401.
3. ID token verified with `jose` against the pool JWKS (`verifyCognitoToken`).
4. `resolveLocalUser`: find `Auth` by `cognitoSub`, else by email; reject if missing ("not provisioned"), on identity mismatch, or if the company is inactive.
5. Cache `user:<email>` in Redis.
6. Set `access_token` cookie (httpOnly, `secure` in production, `sameSite: lax`) and a refresh-token cookie scoped to `/api/auth`.
7. Response: `{ user: { id, email, role, tenantId, permissions }, tokens: { accessToken, idToken, expiresIn } }`. The frontend stores `hrms.user`, `hrms.accessToken`, `hrms.idToken` in sessionStorage.

## Authenticated requests

`CognitoAuthGuard` reads `Authorization: Bearer <token>` or the `access_token` cookie, rejects tokens in the Redis blacklist, and verifies the token. `TenantContextGuard` then loads the `Auth` row and builds `request.user`.

## Refresh

`host/src/utils/api.ts` on a 401: one shared `POST /api/auth/refresh` (refresh cookie, or `refreshToken` in body for non-browser clients) → Cognito `REFRESH_TOKEN_AUTH` → new access cookie and tokens → retry original request once. Still 401 → `window` event `hrms:auth-logout` → back to login.

## Logout

`POST /api/auth/logout`: blacklists the access token in Redis for 24 h, revokes the refresh token in Cognito, clears both cookies.

## Password reset

`POST /auth/forgot-password` (Cognito `ForgotPassword`; same response whether the account exists) → `POST /auth/reset-password` (Cognito `ConfirmForgotPassword`).

## OAuth / hosted UI

`aws-amplify` (auth package) is configured from `COGNITO_*` settings and can run `signInWithRedirect`; the ID token is sent to `POST /auth/oauth-login`, which follows the same `resolveLocalUser` rules. Whether a social identity provider is configured in the Cognito pool is **NOT VERIFIED** (pool configuration is outside the repository).

## Redis

`REDIS_URL` set → Redis client; unset or failing → in-memory map with TTL timers (not shared across Lambda instances).
