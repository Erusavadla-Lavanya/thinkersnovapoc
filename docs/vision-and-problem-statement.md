# Vision and problem statement

> Covers review items 10 (vision and problem definition) and 09 (planning before building).
> Written: 15 Dec 2026. Update this page when the scope changes.

## Problem statement

Small and mid-sized companies (10–500 employees) in India run HR on spreadsheets, email and chat apps:

- **Attendance** is recorded by hand or in a separate tool, so it is unreliable and hard to audit.
- **Leave requests** are sent by message, approvals get lost, and nobody knows the current status.
- **Payroll** is prepared in spreadsheets with no link to attendance or leave.
- **HR teams answer the same policy questions every day** ("How many casual leaves do I have?", "When is salary paid?").
- **Full HR suites are expensive** and bundle many features a small company does not need yet.

## Vision

One secure platform where any company can sign up, switch on only the HR modules it needs, and give every employee a self-service portal. An AI assistant answers policy questions from that company's own documents.

## Who it is for

| User | Main need |
|---|---|
| Platform owner (super admin) | Onboard and manage many companies from one console |
| Company admin / HR | One place for employees, attendance, leave and payroll; fewer repeated questions |
| Employee | Check in, apply for leave, see payslips and get policy answers without waiting for HR |

## Goals for version 1 (current scope)

1. Multiple companies on one deployment with strict data separation between companies.
2. Secure sign-in with roles (super admin, company admin, employee).
3. Core modules: employees, attendance, leave, payroll (basic).
4. Paid modules switched on per company subscription.
5. An AI HR assistant limited to the company's documents and the user's role.
6. Email notifications for onboarding and leave.
7. Deployable to AWS with infrastructure as code.

## Not in version 1

Statutory payroll (PF, ESI, TDS), leave balances and accrual, shifts and holiday calendars, mobile apps, real payment collection, performance reviews and recruitment. These are in [production-readiness-plan.md](production-readiness-plan.md).

## How success is measured

| Measure | Target |
|---|---|
| Time to onboard a company | Under 5 minutes (super admin form or self-registration) |
| Employee self-service | Check-in and leave application in under 3 clicks each |
| Policy questions answered by the assistant | Answers cite the company document; refuses questions outside the documents |
| Data separation | No company can read another company's data (enforced in the database layer and verified, see [verification/rag-vector-store-verification.md](verification/rag-vector-store-verification.md)) |

## The pitch (one minute)

> HR in small companies still runs on spreadsheets and chat messages. Our HRMS is a multi-tenant platform: a company signs up in minutes, switches on only the modules it pays for (attendance, leave, payroll) and gives every employee a self-service portal. Unlike most HR tools in this segment, it includes an AI HR assistant that answers from the company's own policy documents, never another company's, and respects the employee's role. It runs serverless on AWS, so the cost grows with usage instead of starting high.

## How the plan was built

The architecture and module split were decided first and recorded in [`context/decisions/architecture-decisions.md`](../context/decisions/architecture-decisions.md). Each module then has its own context file in [`context/modules/`](../context/modules). The development workflow is described in [development-process.md](development-process.md).
