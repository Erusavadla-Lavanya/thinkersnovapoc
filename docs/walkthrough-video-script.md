# Video walkthrough script (about 8 minutes)

> Covers review item 19 (hand-off: publish to git and share the URL with a video walkthrough).
> Record with OBS Studio or the Windows Snipping Tool (screen recording), both free. Upload as an unlisted YouTube or Google Drive video and put the link at the top of the root `README.md`.

## Before recording
- Start the back end (`cd backend && npm run start:dev`) and the front end (`cd frontend && npm run dev`); check `http://localhost:4000/api/health`.
- Start Ollama; set up SMTP so emails arrive.
- Prepare: the super admin login, a test company name and domain, and two email inboxes you can open (admin and employee).
- Close unrelated tabs; zoom the browser to 110%.

## Script

| Time | Show | Say |
|---|---|---|
| 0:00 | Title slide or README | The problem (HR on spreadsheets), who it is for, the one-line pitch ([vision](vision-and-problem-statement.md)) |
| 0:45 | VS Code: root folder | Structure map: `frontend/`, `backend/`, `deploy/`, `context/`, `ai-agent/`, `docs/` |
| 1:30 | `backend/src` + `frontend/packages/host/src` | Feature modules on the back end; layout / ui / pages on the front end |
| 2:15 | Login page → super admin | Sign in; create a company; show the welcome email in the inbox |
| 3:15 | Company admin | Sign in; change the theme (everything recolours); add an employee; show the employee's welcome email with the portal name and link |
| 4:15 | Employee | Sign in; Check In; apply for leave; show the admin's "new leave request" email |
| 5:00 | Company admin | Approve the leave; show the employee's email; show attendance and leave tables |
| 5:45 | AI HR Assistant | Ask "How many casual leave days?" (answer with sources); ask an off-topic question (refused); mention the [verification](verification/rag-vector-store-verification.md) |
| 6:45 | `context/` + `ai-agent/` | Context management: one doc per module, the agent and its health check |
| 7:15 | `deploy/` + `.github/workflows/` | How it deploys to AWS |
| 7:40 | `docs/production-readiness-plan.md` | What is done, the known issues, next steps |

## After recording
- Add the video link and the Git repository URL to the root `README.md`.
- Push to GitHub (do not push `.env` files: `.gitignore` already excludes them).
