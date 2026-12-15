# Technology stack (verified)

> Last verified: 2026-12-15
> Sources: backend/package.json, frontend/package.json, frontend/packages/host/package.json, frontend/packages/auth/package.json, deploy/Dockerfile.backend, deploy/terraform/main.tf, backend/prisma/schema.prisma

Versions are the ranges declared in `package.json`.

## Backend (`backend/package.json`)

| Purpose | Package |
|---|---|
| Framework | `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express` ^10.4.8 |
| Config | `@nestjs/config` ^3.3.0 (global `ConfigModule`) |
| Scheduling | `@nestjs/schedule` ^6.1.3 (payroll cron) |
| ORM | `@prisma/client`, `prisma` ^7.10.1 with `@prisma/adapter-pg` ^7.10.1 and `pg` ^8.23.1 |
| Database | PostgreSQL (`datasource db { provider = "postgresql" }`) |
| Identity | AWS Cognito via `@aws-sdk/client-cognito-identity-provider` ^3.1087.0 |
| Token verification | `jose` ^6.3.1 |
| Cache / token blacklist | `redis` ^6.1.0 with in-memory fallback |
| Validation | `class-validator` ^0.14.1, `class-transformer` ^0.5.1, global `ValidationPipe({ whitelist: true, transform: true })` |
| Cookies | `cookie-parser` ^1.4.7 |
| Rate limiting | `@nestjs/throttler` ^6.8.0 |
| Security headers | `helmet` ^8.3.1 |
| Email | `nodemailer` ^7 over SMTP (optional) |
| Language | TypeScript ^5.6.3 (`strict: true`, target ES2021, CommonJS) |
| Tests | Jest ^29.7.0 with `ts-jest` (config inline in `package.json`, `rootDir: src`) |
| Lint | `eslint` ^8.57.1 with `@typescript-eslint` ^8, config `backend/.eslintrc.cjs` |
| Seed runner | `ts-node` (`prisma.config.ts` → `ts-node prisma/seed.ts`) |

## Frontend (`frontend/`)

| Purpose | Package |
|---|---|
| UI | `react`, `react-dom` ^18.3.1 |
| Language | TypeScript ^5.6.3 (`tsconfig.base.json`, `moduleResolution: Bundler`) |
| Routing | `react-router-dom` ^7.18.1 (host) |
| Bundling | `webpack` ^5.95.0, `webpack-dev-server`, `ts-loader`, `html-webpack-plugin` |
| Micro-frontends | Webpack 5 `ModuleFederationPlugin` |
| Styling | `tailwindcss` ^3.4.14, `postcss`, `autoprefixer` |
| Icons | `lucide-react` ^1.24.0 |
| Cognito hosted UI / OAuth | `aws-amplify` 6.15.7 (auth package) |
| Dev runner | `concurrently` ^9.1.0, npm workspaces |
| Tests | **None.** No test framework is installed. |

## Infrastructure (`deploy/`)

| Purpose | Technology |
|---|---|
| Backend image | Docker, `node:20-slim`, AWS Lambda Web Adapter 0.8.4 |
| Hosting | AWS Lambda + API Gateway (HTTP API) for backend; S3 + CloudFront for frontend; ECR for images |
| IaC | Terraform, default region `ap-south-1` |
| CI/CD | GitHub Actions `.github/workflows/deploy.yml` (3 jobs, Node 24 actions; see deployment.md) |

## Local tooling observed

Node v26.13.0 and npm 11.20.0 on the development machine (2026-12-14). The Docker image uses Node 20.
