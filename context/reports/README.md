# Report cards

> Last verified: 2026-12-14
> Sources: ai-agent/src/reports/report-generator.ts

GLOBAL AGENT writes one Markdown report per task:

| Folder | Task type |
|---|---|
| `features/` | feature implementation |
| `bug-fixes/` | bug fix |
| `reviews/` | code review |

File name: `<task-id>-<short-title>.md`. Each report lists the request, affected modules, files created and modified, database changes, API changes, summary, root cause (bugs), commands run with real results, review findings, security and tenant-isolation review, remaining issues, context docs updated, a final status and a plain-language summary.

## Statuses

| Status | Meaning |
|---|---|
| COMPLETED | Change made, every required check ran and passed, no open review issues |
| COMPLETED WITH WARNINGS | As above, but an area had no tests or the review raised non-critical warnings |
| PARTIALLY COMPLETED | Change made, but a required check failed or did not run, or a critical review issue remains |
| BLOCKED | Stopped before or during the change (needs approval, git, a model, or 3 fix attempts used) |
| FAILED | An error stopped the task and nothing usable was produced |
