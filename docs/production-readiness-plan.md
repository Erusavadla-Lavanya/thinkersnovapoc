# Production readiness plan

> Covers review items 20 (cloud deployment plan), 21 (proof of concept vs production) and 22 (stabilise one flow, list known issues openly).
> Assessment date: 15 Dec 2026. Open issues: [`context/known-issues.md`](../context/known-issues.md).

## Where the project stands

| Area | Status |
|---|---|
| Architecture | **Production-shaped:** multiple companies, data separation in the database layer, Cognito sign-in, roles, module subscriptions, infrastructure as code |
| Security basics | Done: secrets out of git, rate limiting, security headers, input validation, tenant isolation, health endpoint |
| HR features | Basic: no statutory payroll, no leave balances, no shifts or holidays |
| Tests | 25 back-end unit tests, context and agent tests; **no front-end or end-to-end tests** |
| Deployment | Terraform and workflow written; **never run** |

Re-architecting from scratch is **not** needed. The architecture already matches a production brief. The gaps are features, tests and operations, and they can be closed step by step.

## Cloud deployment plan (decided)

```
Browser ──► CloudFront ──┬──► S3 (front end: host + auth bundles)
                         └──► /api/* ──► API Gateway (HTTP) ──► Lambda (NestJS container from ECR)
                                                                   ├──► PostgreSQL (RDS)
                                                                   ├──► Cognito (sign-in)
                                                                   ├──► SMTP / SES (email)
                                                                   └──► AI model API (hosted)
```

- Region `ap-south-1` (Mumbai) for data residency in India.
- Deploy on push to `main` (`.github/workflows/deploy.yml`); migrations run with `prisma migrate deploy`.
- The structure supports this: the back end is a standalone container, and the front end is a set of static bundles.

## Stabilise first: the core end-to-end flow

Before adding features, this flow must work and be covered by tests:

1. Super admin creates a company → the company admin receives an email.
2. The company admin signs in and adds an employee → the employee receives an email.
3. The employee signs in, checks in and checks out, and applies for leave → the admin receives an email.
4. The admin approves the leave → the employee receives an email; attendance and leave show in both dashboards.

Status: every step works locally (check-in fixed on 15 Dec 2026); automated end-to-end tests do not exist yet.

## Roadmap

### Phase 1: Stabilise (next)
- [ ] End-to-end tests for the core flow (for example Playwright) and service tests for employees and payroll
- [ ] Database foreign keys from attendance, leave and payroll to employee (KI-004)
- [ ] Show an error when Cognito rejects an admin-typed password
- [ ] Front-end refactor: [frontend-refactor-plan.md](frontend-refactor-plan.md)

### Phase 2: Go live (pilot company)
- [ ] Rotate the AWS keys and the database password; IAM role for Lambda; secrets in AWS Secrets Manager or SSM
- [ ] RDS PostgreSQL with automated backups; test a restore
- [ ] Run the deploy workflow to a staging environment, then production
- [ ] Redis (ElastiCache) so logout and rate limits are shared across Lambda instances
- [ ] Hosted AI model instead of local Ollama
- [ ] CloudWatch alarms on errors, latency and `/api/health`
- [ ] Email through Amazon SES or Brevo instead of Gmail
- [ ] Privacy policy and DPDP basics (consent, data export and deletion)

### Phase 3: Product depth
- [ ] Leave balances and accrual; holiday calendar
- [ ] Payroll deductions: PF, ESI, TDS, professional tax; payslip PDF
- [ ] Real URLs (`BrowserRouter`)
- [ ] Real payments (Razorpay) for paid plans; differentiate Standard and Premium plans
- [ ] pgvector for the AI assistant (KI-005)

## Known issues policy

Known issues are listed openly in [`context/known-issues.md`](../context/known-issues.md) with an ID, impact and, once fixed, the fix date. Nothing is hidden from reviewers.
