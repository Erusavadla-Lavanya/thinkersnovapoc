# Development process

> Covers review items 09, 11, 12 (planning, structure rules, traceability), 14–15 (context management, AIDLC) and 24–26 (tooling).

## 1. Plan first, then build

Every change follows the same order:

| Step | Output | Where |
|---|---|---|
| 1. Brainstorm the change with the AI: goal, users, risks | Short problem statement | Task description or `docs/` |
| 2. Find the affected modules | List of modules and files | `context/modules/*.md` (keywords help the agent find them) |
| 3. Decide the design before coding | Decision, alternatives, consequences | `context/decisions/` for anything architectural |
| 4. Implement in small steps | One focused change per commit | git |
| 5. Verify | Type check, lint, tests, build, manual check in the browser | Commands in `context/testing-strategy.md` |
| 6. Update the context | Docs changed in the same commit as the code | `context/` (the agent tests fail if a doc names a file that no longer exists) |

## 2. Written rules for AI-generated code

The AI works from written rules instead of guesses:

- **Structure and conventions:** [`context/coding-standards.md`](../context/coding-standards.md), including file size limits.
- **Security:** [`context/security-guidelines.md`](../context/security-guidelines.md): never read `.env` contents, tenant isolation, DTO validation.
- **Architecture:** [`context/architecture.md`](../context/architecture.md) and [`context/decisions/`](../context/decisions).

**Review before accepting.** Every AI change is checked against these rules: correct folder, existing patterns reused, no new libraries without approval, DTO validation, tenant scoping, tests next to the code. Changes that break a rule are corrected before commit.

## 3. Traceable, small commits

- Work in small steps; commit after each verified step, so every generated change can be found and reverted.
- Commit message: what changed and why. Mark AI-assisted commits with a `Co-Authored-By:` line.
- Never commit `.env` files (excluded in `.gitignore`); templates live in `.env.example`.
- Branch from `main` for larger features; `main` deploys on push.

```bash
git log --oneline          # see every change
git show <commit>          # see exactly what a change did
git revert <commit>        # undo one change safely
```

## 4. Context management and AIDLC

The project is set up so it does not outgrow the AI's context window:

| Piece | Purpose |
|---|---|
| [`context/`](../context) | Source of truth for AI and developers: architecture, API, database, auth, rules, one file per module. Each file lists its sources and a "Last verified" date. |
| [`ai-agent/`](../ai-agent) GLOBAL AGENT | Coordinator, editing, testing and reviewer agents. Loads only the context files relevant to a task (matched by module keywords), so the prompt stays small. Safety: path guard, command allowlist, at most 3 fix attempts, never reads `.env`. |
| Context health check | The agent marks a doc **stale** when its sources changed after its verified date and **invalid** when a source no longer exists; its tests fail on invalid docs. |
| `backend/src/aidlc/` | AIDLC workflows inside the product (the page is hidden in the UI for now). |
| [`context/reports/`](../context/reports) | Agent reports for reviews, features and bug fixes. |

## 5. Tooling and AI budget

| Item | Practice |
|---|---|
| Coding tool | Claude Code (CLI / VS Code), which reads project files and `context/` docs, runs checks and works with git: it fits the AIDLC workflow. Confirm any new tool supports reading `context/` and running commands before switching. |
| Paid vs free | A paid AI coding plan for the build month (about ₹1,000–2,000) avoids stalls. The program covers this for selected projects. |
| Credit budget | Plan the week first: list tasks, estimate them, and spend generation on implementation, not on re-prompting an unclear idea. Planning and reviewing in small steps uses fewer credits than regenerating. |
| Local AI for the product | Ollama (free) for development. Use a hosted model for production (see the production plan). |
