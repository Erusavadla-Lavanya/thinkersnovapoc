# Project context: entry point

> Last verified: 2026-12-15
> Sources: backend/src/app.module.ts, frontend/package.json, deploy/Dockerfile.backend

This folder is the single source of project knowledge for GLOBAL AGENT (`ai-agent/`) and for developers.
Every file was built from the source code in `backend/`, `frontend/` and `deploy/`.
Human-facing product, process, design and verification docs live in `docs/` (index: `docs/README.md`); the setup guide and structure map are in the root `README.md`.

## Conventions

- Each file starts with `Last verified: YYYY-MM-DD` and `Sources:`. The context engine marks a file **stale** when any listed source changed after that date or no longer exists.
- Anything that could not be verified from code is marked **NOT VERIFIED**.
- Setting values are never written here; only setting names.

## Read order for agents

1. `README.md` (this file) and `project-overview.md`: always loaded.
2. The module file(s) in `modules/` for the area a task touches.
3. Cross-cutting docs as needed: `authorization-and-tenancy.md` (any backend or DB change), `database-schema.md` (DB change), `api-reference.md` (API change), `frontend-architecture.md` (UI change), `coding-standards.md` (any code change), `testing-strategy.md` (validation).

## Files

| File | Covers |
|---|---|
| project-overview.md | What the product is, roles, top-level layout |
| technology-stack.md | Verified libraries and versions |
| architecture.md | How the pieces fit together |
| frontend-architecture.md | Workspaces, Module Federation, routing, state, API client |
| backend-architecture.md | NestJS modules, global guards, interceptor, middleware |
| database-schema.md | Prisma models, relations, indexes, migrations, seed |
| api-reference.md | Every route: method, path, roles, body, frontend caller |
| authentication-flow.md | Login, refresh, logout, password reset, Cognito |
| authorization-and-tenancy.md | Roles, permissions, module subscriptions, tenant filter |
| business-logic.md | Rules implemented in services |
| frontend-flows.md | What each role sees and does in the UI |
| integration-flow.md | Request path from UI to database |
| testing-strategy.md | What tests exist and which commands are valid |
| security-guidelines.md | Rules every change must respect |
| environment-configuration.md | Setting names per package |
| deployment.md | Docker, Terraform, CI |
| coding-standards.md | Patterns to follow |
| known-issues.md | Verified problems and gaps |
| global-agent-workflow.md | How GLOBAL AGENT processes a task |
| modules/*.md | One file per backend module |
| decisions/*.md | Architecture and implementation decision records |
| reports/ | Report cards written by GLOBAL AGENT |
