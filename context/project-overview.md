# Project overview

> Last verified: 2026-12-18
> Sources: backend/src/app.module.ts, backend/prisma/schema.prisma, frontend/package.json, frontend/packages/host/src/App.tsx

## What it is

A **multi-tenant HRMS** (human resource management system). Many companies (tenants) share one backend and one PostgreSQL database. Each company manages its employees, attendance, leave and payroll. A platform-level AI assistant answers questions from uploaded documents (RAG). A text-only AIDLC planning pipeline exists for platform developers.

## Roles

| Role | Scope | Home route |
|---|---|---|
| `super_admin` | Whole platform (no tenant; `Auth.tenantId` is null) | `/admin/dashboard` |
| `tenant_admin` | One company | `/company/dashboard` |
| `employee` | Their own records in one company | `/employee/home` |

## Top-level layout

| Folder | Contents |
|---|---|
| `backend/` | NestJS API (`/api`, port 4000), Prisma schema, migrations, seed, Jest tests |
| `frontend/` | npm workspaces: `host` (shell app), `auth` (login/register remote), `employees`, `payroll`, `attendance` (remotes not loaded by host) |
| `deploy/` | `Dockerfile.backend` and Terraform for AWS |
| `controlhub/` | Out of scope for GLOBAL AGENT; not read |
| `context/` | This documentation |
| `ai-agent/` | GLOBAL AGENT developer tool |

## Business modules

Employees, Attendance, Leave, Payroll (tenant features); Companies (settings, theme, plan, KPIs); Auth (users, tenants, logs, email templates); RAG (document Q&A); AIDLC (plan generation; page hidden, not used); AI (model client); Mail (SMTP notifications); Health (`/api/health`). Dashboard (per role) and Profile (My Profile, personal documents).

## Version control

Git repository, branch `main`. A push to `main` deploys to AWS (deployment.md).
