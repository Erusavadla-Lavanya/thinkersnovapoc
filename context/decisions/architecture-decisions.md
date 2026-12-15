# Architecture decisions

> Last verified: 2026-12-15
> Sources: backend/src/aidlc/aidlc-orchestrator.service.ts, backend/src/ai/ai.service.ts, backend/package.json, frontend/package.json

Format: ID, decision, reason, consequences.

## ADR-001: GLOBAL AGENT is a separate package (`ai-agent/`)

- **Decision:** Node.js + TypeScript CLI with its own `package.json`, outside the backend app module and the frontend workspaces.
- **Reason:** it is a developer tool, not an HRMS feature; it must not change HRMS runtime behaviour or deployments. TypeScript matches the existing stack.
- **Consequences:** separate install and tests; the Dockerfile and frontend build do not include it.

## ADR-002: Reuse the AIDLC vocabulary, do not duplicate the AIDLC module

- **Decision:** GLOBAL AGENT uses the same phase/role vocabulary as `backend/src/aidlc` (requirement analysis, architecture, database, frontend, backend, QA, security, code review, documentation) but runs locally and edits files.
- **Difference:** `backend/src/aidlc` is an HTTP feature for super admins that stores **text plans** in `AidlcWorkflow`; it never touches files. GLOBAL AGENT changes source code on a git branch, runs checks and writes report cards.
- **Consequences:** the AIDLC module and its commented-out page stay untouched (the owner does not use AIDLC, 2026-12-15); GLOBAL AGENT does not call it.

## ADR-003: OpenAI-compatible model endpoint with its own settings

- **Decision:** `AGENT_AI_BASE_URL`, `AGENT_AI_API_KEY`, `AGENT_AI_MODEL` in `ai-agent/.env`, same protocol as `AiService` (`/chat/completions`).
- **Reason:** works with hosted providers and local servers (e.g. Ollama, LM Studio) without coupling to the HRMS's AI settings.
- **Consequences:** without a model, code-changing tasks stop as BLOCKED; analysis commands still work. The HRMS `local-fallback` output is never used as code.

## ADR-004: Safety enforced in code

- **Decision:** a path guard (deny `controlhub/`, `.env*` except `.env.example`, `node_modules`, `dist`, lock files, binaries, Terraform state, `.git`, anything outside the repo) and a command allowlist (run by id, fixed arguments) are enforced in `ai-agent/src/safety/` and covered by tests.
- **Consequences:** agents cannot run arbitrary shell commands or read secrets, even if a model asks for it.

## ADR-005: Work on local `agent/<task-id>` branches

- **Decision:** code-changing tasks require a git repository. Each task creates a local branch `agent/<task-id>` and commits its changes there. The agent never merges, pushes, or commits to any other branch.
- **Reason:** gives a reviewable diff and an easy undo (`git branch -D`).
- **Consequences:** until `git init` and a baseline commit are approved and done, code-changing tasks stop as BLOCKED.
