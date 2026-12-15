# Competitive and structural research

> Covers review items 13 (research into comparable products) and 07 (standard structure).
> Product information is from public product pages and general market knowledge as of December 2026. Features and prices change often: check the vendors' sites before quoting them.

## 1. Comparable products

| Product | Typical customer | Strengths | Gaps for our target user |
|---|---|---|---|
| **Keka** | Indian SMB to mid-market | Strong Indian payroll and compliance, attendance, performance | Priced per employee per month; many bundled features a 20-person company does not use |
| **Zoho People** (+ Zoho Payroll) | SMB already using Zoho | Large ecosystem, configurable forms, low entry price | HR and payroll are separate products; setup can be complex |
| **greytHR** | Indian SMB | Indian statutory payroll, a long track record, employee self-service | Older interface; AI features limited |
| **Darwinbox** | Large enterprises | Very broad suite, mobile-first, analytics | Enterprise pricing and implementation time |
| **BambooHR** | US/global SMB | Clean UX, employee records, onboarding | No Indian payroll; US-focused pricing |

## 2. How this HRMS differs

| Area | This project | Typical competitor |
|---|---|---|
| **Multi-tenant SaaS from day one** | One deployment serves many companies; tenant filtering is enforced in the data layer (Prisma extension) plus request guards | Usually the same, but closed source; not a template you can deploy yourself |
| **Pay only for the modules you use** | Attendance, leave and payroll are switched on per company (`TenantModule`), enforced by the API guard and the sidebar | Plans bundle many modules |
| **AI HR assistant limited to the company's documents** | Answers only from that company's documents, filtered by the user's role, and shows its sources; refuses off-topic questions (verified) | AI chat is newer and often generic |
| **Serverless cost profile** | Lambda + S3 + CloudFront: near-zero cost when idle | Fixed hosting cost |
| **Company branding** | Theme colour per company, applied for every user of that company | Usually paid add-on or enterprise only |
| **Developed with an AI agent from documented context** | `context/` docs plus the GLOBAL AGENT keep AI-generated changes within written rules | Not applicable |

**Where we are behind:** statutory payroll (PF, ESI, TDS, professional tax), leave balances, shift rosters, mobile apps, integrations (biometric devices, accounting) and a long track record. These are in the [production readiness plan](production-readiness-plan.md).

**Positioning:** a small company that needs attendance, leave and simple payroll now, wants an AI assistant for policy questions, and does not want to pay for a full HR suite.

## 3. How real projects are structured (and how ours compares)

| Practice in enterprise projects | What we do |
|---|---|
| Separate front end and back end with independent builds and deploys | `frontend/` and `backend/`, separate `package.json`, ports and deploy steps |
| Back end organised by feature module (NestJS convention: module, controller, service and DTOs per feature) | `backend/src/<feature>/` for auth, employees, attendance, leave, payroll, companies, rag, mail, health |
| Database schema and migrations under version control | `backend/prisma/schema.prisma` + `migrations/` |
| Front end split into layout, shared UI and feature pages; data fetching in hooks | `components/layout`, `components/ui`, `pages/<area>/`, `pages/tenant-admin/hooks/` |
| Micro-frontends for independently deployable UI parts | Webpack Module Federation: `host` + `auth` remotes |
| Infrastructure as code | `deploy/terraform/` |
| CI/CD from the repository root | `.github/workflows/deploy.yml` |
| Architecture decision records | `context/decisions/` |
| Environment templates, secrets never committed | `.env.example` files; `.gitignore` excludes `.env` |

Remaining structural gaps: two large page files and three unused front-end remotes (see [frontend-refactor-plan.md](frontend-refactor-plan.md)).
