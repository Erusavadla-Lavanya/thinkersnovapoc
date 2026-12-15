# HRMS – Multi-Tenant HR Management Platform

A software-as-a-service (SaaS) HR system where many companies (tenants) share one platform. Each company sees only its own data. A company subscribes to the modules it needs: attendance, leave and payroll. An AI HR assistant answers employee policy questions using only that company's documents.

> **Video walkthrough:** _add the link after recording (script: [docs/walkthrough-video-script.md](docs/walkthrough-video-script.md))_
> **Repository:** _add the Git URL after publishing_

## The problem it solves

Small and mid-sized companies run HR on spreadsheets, email and WhatsApp. Attendance is unreliable, leave approvals get lost, and HR answers the same policy questions every day. Full HR suites are expensive and bundle features a small company does not need. Details: [docs/vision-and-problem-statement.md](docs/vision-and-problem-statement.md).

## What it does

| Role | Can do |
|---|---|
| **Super admin** (platform owner) | Register companies, approve self-registrations, suspend or reactivate companies, manage the module catalogue |
| **Company admin** | Manage employees, attendance, leave approvals, payroll, the company theme and the knowledge base for the AI assistant |
| **Employee** | Check in and out, apply for leave, view payslips, ask the AI HR assistant |

Plus email notifications (welcome emails, leave requests and decisions), a theme colour per company, rate limiting and a health endpoint.

## Structure map

```
enterprise-main/
├── backend/                 NestJS API (port 4000): all server code
│   ├── src/
│   │   ├── main.ts          entry point: security headers, CORS, validation
│   │   ├── app.module.ts    wires every feature module
│   │   ├── auth/            sign-in (AWS Cognito), guards, roles, tenants
│   │   ├── employees/       employee records
│   │   ├── attendance/      check-in / check-out
│   │   ├── leave/           leave requests and approvals
│   │   ├── payroll/         payroll records + monthly scheduler
│   │   ├── companies/       company settings, theme, modules
│   │   ├── rag/             AI assistant: chunking, vector store, query engine
│   │   ├── ai/              AI provider client (OpenAI-compatible, e.g. Ollama)
│   │   ├── aidlc/           AI development lifecycle workflows
│   │   ├── mail/            SMTP email + templates
│   │   ├── health/          GET /api/health
│   │   └── prisma/          database client + automatic per-tenant filtering
│   └── prisma/              schema.prisma, migrations, seed.ts
├── frontend/                React + Module Federation: all UI code
│   └── packages/
│       ├── host/            main shell (port 3000): layout, routing, dashboards
│       │   └── src/
│       │       ├── components/  layout/ (sidebar, header) · ui/ (shared) · routing/
│       │       ├── pages/       super-admin/ · tenant-admin/ (+ hooks/) · employee/ · ai/
│       │       ├── utils/       api client
│       │       └── theme.ts     per-company colour theme
│       ├── auth/            login, register, forgot password (port 3001)
│       └── employees/ payroll/ attendance/   standalone remotes (built, not loaded by host)
├── deploy/                  AWS: Dockerfile.backend + Terraform (Lambda, API Gateway, S3, CloudFront)
├── .github/workflows/       CI/CD deploy workflow
├── context/                 AI context docs: architecture, API, schema, rules, one file per module
├── ai-agent/                GLOBAL AGENT: AI coding agent that works from context/
├── docs/                    product, process, design, research and verification docs
└── sample-documents/        sample HR policy for the AI assistant
```

Where to find things: [docs/README.md](docs/README.md) (human docs) · [context/README.md](context/README.md) (architecture and rules).

## Tech stack

| Layer | Technology |
|---|---|
| Front end | React 18, TypeScript, Webpack 5 Module Federation, Tailwind CSS, React Router |
| Back end | NestJS 10, TypeScript, Prisma 7, PostgreSQL |
| Identity | AWS Cognito (passwords never stored in the database) |
| AI assistant | Retrieval over stored document chunks with embeddings; any OpenAI-compatible model (Ollama locally) |
| Email | Nodemailer over SMTP |
| Cloud | AWS Lambda (container), API Gateway, S3, CloudFront, ECR, provisioned with Terraform |
| Quality | Jest, ESLint, TypeScript strict mode |

## Run it locally

**You need:** Node.js 20+, PostgreSQL, an AWS Cognito user pool, and optionally Ollama and an SMTP account.

### 1. Back end

```bash
cd backend
cp .env.example .env            # fill in DATABASE_URL, Cognito IDs, optional AI and SMTP settings
npm install
npx prisma migrate deploy       # create tables
npx prisma generate
npx prisma db seed              # modules, permissions, email templates, optional super admin
npm run start:dev               # http://localhost:4000/api/health should return {"status":"ok"}
```

### 2. Front end

```bash
cd frontend
cp packages/host/.env.example packages/host/.env   # Cognito IDs, API_URL=http://localhost:4000/api
npm install
npm run dev                      # open http://localhost:3000
```

### 3. Optional

| Feature | Setup |
|---|---|
| AI assistant | Install Ollama, `ollama pull llama3.2:3b` and `ollama pull nomic-embed-text`, set `AI_*` in `backend/.env` |
| Email | Set `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` (Gmail App Password), `MAIL_FROM`, `PORTAL_URL` |
| AI coding agent | `cd ai-agent && npm install && npm test` |

The full list of settings (names only): [context/environment-configuration.md](context/environment-configuration.md).

## Checks

| Check | Command |
|---|---|
| Back-end tests | `cd backend && npm test` |
| Back-end lint | `cd backend && npm run lint` |
| Back-end type check | `cd backend && npx tsc --noEmit` |
| Front-end type check | `cd frontend && npm run typecheck` |
| Front-end build | `cd frontend && npm run build` |
| Context docs and agent | `cd ai-agent && npm test` |

## Deployment

On every push to `main`, the GitHub workflow builds the back-end image, provisions AWS with Terraform, runs database migrations, builds the front end to S3 and invalidates CloudFront. Required secrets and details: [context/deployment.md](context/deployment.md).

## Project status

The architecture is production-shaped (multiple companies, Cognito sign-in, roles, infrastructure as code). Some HR features are still basic. Open issues are listed in [context/known-issues.md](context/known-issues.md), and the plan to production is in [docs/production-readiness-plan.md](docs/production-readiness-plan.md). The review checklist with the status of each item: [docs/review-checklist.md](docs/review-checklist.md).
