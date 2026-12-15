# Module: health

> Last verified: 2026-12-15
> Sources: backend/src/health/health.controller.ts, backend/src/health/health.module.ts, backend/src/app.module.ts

**Keywords:** health, healthcheck, uptime, liveness, readiness, status, monitoring

## Backend files
`backend/src/health/` controller, module.

## Frontend files
None. Used by load balancers and uptime monitors.

## Behaviour
`GET /api/health` is `@Public()` and `@SkipThrottle()`. Runs `SELECT 1` with a 3 s timeout: 200 `{ status: "ok", database: "up", responseTimeMs }`, or 503 `{ status: "error", database: "down" }`. No tenant data, no auth.

## Tests
None.
