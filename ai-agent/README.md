# GLOBAL AGENT

A development assistant for the `enterprise-main` HRMS. You describe a feature or a bug in plain language; GLOBAL AGENT plans the change, edits the code on a separate git branch, runs the project's real checks, reviews the result and writes a report card to `context/reports/`.

It is a **developer tool**. It is not part of the HRMS backend or frontend, is not deployed, and does not change how the HRMS behaves for its users.

## Setup

Requires Node.js 20 or newer.

```bash
cd ai-agent
npm install
npm run build
```

Configure a model (needed for `explain`, `plan`, `feature` and `bug`). Copy `.env.example` to `.env` and fill in:

| Setting | Example |
|---|---|
| `AGENT_AI_BASE_URL` | `https://api.openai.com/v1`, or a local server such as `http://localhost:11434/v1` (Ollama) or `http://localhost:1234/v1` (LM Studio) |
| `AGENT_AI_API_KEY` | your key (can be empty for local servers) |
| `AGENT_AI_MODEL` | the model name the endpoint expects |

Any server that speaks the OpenAI `/chat/completions` protocol works. Code quality depends heavily on the model; small local models will often produce edits that fail the checks.

Code-changing commands also need git: the repository must be a git repository with a baseline commit and no uncommitted changes. GLOBAL AGENT will not set this up itself.

## Commands

Run as `npm run agent -- <command>` (or `node dist/src/cli.js <command>`).

| Command | Model needed | What it does |
|---|---|---|
| `analyze` | no | Git status, model status, modules, tests, lint, context health |
| `context:check` | no | Lists each `context/` doc as fresh, stale or invalid |
| `context:query "<text>"` | no | Shows which docs and source files a request would load |
| `validate [backend] [frontend] [database]` | no | Runs the allowlisted checks |
| `review <module>` | no (better with) | Reviews a module's code and writes a report to `context/reports/reviews/` |
| `history` | no | Past tasks and their report cards |
| `explain "<question>"` | yes | Answers a question about the code from the context |
| `plan feature\|bug "<text>"` | yes | Shows the plan only; changes nothing |
| `feature "<requirement>"` | yes | Full workflow (below) |
| `bug "<description>"` | yes | Same, plus root cause and a `context/known-issues.md` entry |

Add `--approve` to `feature`/`bug` when the plan changes the database, touches auth or tenant isolation, or spans several modules. Without it, such tasks stop as BLOCKED after showing the plan in the report.

Examples:

```bash
npm run agent -- analyze
npm run agent -- review leave
npm run agent -- explain "How does employee login work?"
npm run agent -- feature "Add an Archive button on the AI assistant page for the existing archive document endpoint"
npm run agent -- bug "The tenant dashboard counts attendance from other days as active today"
```

## What happens in a feature or bug task

1. **Requirement analysis**: areas (backend, frontend, database) and modules.
2. **Context analysis**: loads only the relevant `context/` docs and source files, within a size budget.
3. **Impact analysis**: affected modules and files.
4. **Plan**: tasks for the Database, Backend and Frontend agents. Bugs must name a root cause, or the task stops and lists the missing evidence.
5. **Implementation**: on a new local branch `agent/<task-id>`. Each agent can only write inside its own folders.
6. **Testing**: real commands: backend type check, tests and build; frontend type check and build; `prisma validate` for schema changes.
7. **Fixing**: failures and critical review findings go back to the responsible agent, at most 3 attempts, then BLOCKED.
8. **Review**: deterministic checks (secrets, `tenantId` taken from requests, new tables missing from the tenant filter, removed columns, unsafe raw SQL, missing `@Roles`, duplicate routes, direct `fetch` in pages) plus a model review.
9. **Final validation**: checks re-run after the last fix.
10. **Context update**: entry in `context/decisions/implementation-decisions.md`; bugs also in `context/known-issues.md`.
11. **Report card**: `context/reports/features/` or `bug-fixes/`, and a line in `memory/task-history.jsonl`.

Changes are committed on the `agent/...` branch only. To inspect them, run `git diff <your-branch>`. To discard them, run `git switch <your-branch>` and then `git branch -D agent/<task-id>`. The agent never merges or pushes.

## Safety (enforced in code, covered by tests)

- **Never read:** `controlhub/`, `.env` files (except `.env.example`), `node_modules`, `dist`, lock files, binaries, Terraform state, or anything outside the repository.
- **Never written by agents:** `deploy/`, `.github/`, environment files, anything outside the agent's scope. Scopes are Backend → `backend/src/`, Frontend → `frontend/packages/*/src/`, Database → `schema.prisma` and the tenant filter in `prisma.service.ts`.
- **Commands:** only the allowlist in `config/agent.config.json`. Migrations are created with `--create-only` and never applied. Deploys, Terraform, pushes, `prisma migrate deploy`, new dependencies and `npm run lint:fix` (which rewrites files) are never run. `npm run lint` (read-only) is allowed as `backend:lint`.
- **Honest status:** a task is COMPLETED only when every required check ran and passed and no critical finding is open. Missing tests give COMPLETED WITH WARNINGS.

## Layout

```
ai-agent/
├── config/agent.config.json   limits, deny lists, write scopes, command allowlist
├── prompts/                   role prompts for the model (backend, frontend, database, analysis, plan, explain, edit format)
├── src/
│   ├── cli.ts                 command-line entry
│   ├── config.ts              config and model settings
│   ├── safety/                path-guard.ts, command-runner.ts
│   ├── context/               context-engine.ts (retrieval, module detection, health)
│   ├── llm/                   llm-client.ts (OpenAI-compatible)
│   ├── git/                   git.ts (branch and commit on agent/* only)
│   ├── edits/                 file-editor.ts (scoped edits, before/after record)
│   ├── agents/                coordinator, editing agents (backend/frontend/database), reviewer, testing
│   └── reports/               report-generator.ts, status.ts
├── tests/                     node:test suites (fake model, fake runner, fake git, temp repos)
└── memory/                    task-history.jsonl
```

Run the agent's own tests with `npm test`.

Project knowledge lives in `../context/`; start at `../context/README.md`. Relationship to `backend/src/aidlc` (text-only plans): see `../context/decisions/architecture-decisions.md` (ADR-002).

## Not built yet

- The optional local web UI (Milestone 6).
- A live end-to-end demonstration on a branch. It needs git to be set up and a model configured.
