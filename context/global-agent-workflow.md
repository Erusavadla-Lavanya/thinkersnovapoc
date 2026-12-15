# GLOBAL AGENT workflow

> Last verified: 2026-12-15
> Sources: ai-agent/src/agents/coordinator.ts, ai-agent/src/agents/testing-agent.ts, ai-agent/src/agents/reviewer-agent.ts, ai-agent/src/safety/path-guard.ts, ai-agent/src/safety/command-runner.ts, ai-agent/config/agent.config.json

How to run it: see `ai-agent/README.md`.

## Phases (per task)

| # | Phase | Done by | Output |
|---|---|---|---|
| 1 | Requirement analysis | Coordinator (+ model) | summary, task type, areas (backend/frontend/database), modules, risk |
| 2 | Context analysis | Context engine | targeted docs and source files within a size budget |
| 3 | Impact analysis | Coordinator | affected modules and files |
| 4 | Plan | Coordinator (+ model) | tasks per agent, expected outcomes. **Needs `--approve`** when the task touches the database, auth, or more than one module |
| 5 | Implementation | Backend / Frontend / Database agents | file edits inside each agent's allowed folders, on branch `agent/<task-id>` |
| 6 | Testing | Testing agent | allowlisted checks per area with real exit codes (backend: typecheck → lint → test → build) |
| 7 | Fixing | Responsible agent | at most 3 attempts in total, then BLOCKED |
| 8 | Review | Reviewer agent | deterministic checks (secrets, tenant isolation, roles, duplicate routes, `controlhub/`) plus model review |
| 9 | Final validation | Testing agent | checks re-run after fixes |
| 10 | Context update | Coordinator | entry in `decisions/implementation-decisions.md`; bugs in `known-issues.md` |
| 11 | Report card | Report generator | `context/reports/...` and a line in `ai-agent/memory/task-history.jsonl` |

## Agent write scopes

| Agent | May write |
|---|---|
| Backend | `backend/src/**` |
| Frontend | `frontend/packages/*/src/**` |
| Database | `backend/prisma/schema.prisma`, `backend/src/prisma/prisma.service.ts` (tenant filter list only); creates migrations with `--create-only` |
| Coordinator | `context/**`, `ai-agent/memory/**` |

## Needs human approval

Applying migrations, deleting data, deploys, Terraform, AWS/Cognito changes, installing new dependencies, `git init`, merging or pushing. None of these are in the command allowlist.
