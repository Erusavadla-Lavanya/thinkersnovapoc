# Deployment

> Last verified: 2026-12-14
> Sources: deploy/Dockerfile.backend, deploy/terraform/main.tf, deploy/terraform/variables.tf, deploy/terraform/outputs.tf, backend/.github/workflows/deploy.yml, frontend/.github/workflows/deploy.yml

## Backend image (`deploy/Dockerfile.backend`, build context = repo root)

Two stages on `node:20-slim` (+ openssl). Builder: `npm ci`, copy backend, **remove `.env`**, `prisma generate` with a dummy URL, `npm run build`. Runner: AWS Lambda Web Adapter 0.8.4 extension, `dist`, `node_modules`, `prisma`, `prisma.config.ts`; `PORT=4000`, `NODE_ENV=production`; `CMD node dist/main.js`.

## AWS (`deploy/terraform`, region variable default `ap-south-1`)

ECR repository; S3 bucket (website config, public access block, OAC bucket policy); IAM role for Lambda + basic execution + Cognito admin policy scoped to the pool/client; Lambda from the ECR image (`:latest`, 512 MB, 30 s, image changes ignored by Terraform); API Gateway HTTP API with a default route to Lambda; CloudFront with the S3 origin (default) and API Gateway origin for `/api/*` (no caching). Outputs: ECR URL, CloudFront domain and distribution id, bucket name, API URL, Lambda name.

`variables.tf` has default values for Cognito identifiers. `database_url` is a variable supplied at apply time.

No Terraform state files are in the repository. Remote state backend configuration: **NOT VERIFIED**.

## CI (`deploy.yml`)

On push to `main`: checkout, Node 20, `npm ci` (at repo root), Terraform 1.9.2, AWS credentials, verify secrets, Terraform ECR init, build and push image, `terraform apply`, Prisma migrations (only with `RUN_SEED=true` for the seed), build frontend modules, upload to S3, update Lambda, invalidate CloudFront.

**Caveat:** the file exists only at `backend/.github/workflows/deploy.yml` and `frontend/.github/workflows/deploy.yml` (identical). GitHub runs workflows only from the repository root `.github/workflows/`, and the repo root has no `package.json` for `npm ci`. As stored, CI does not run.

## Manual local run

Backend: `npm install`, `npx prisma migrate deploy`, `npx prisma generate`, `npx prisma db seed`, `npm run start:dev`. Frontend: `npm install`, `npm run dev`, open http://localhost:3000.
