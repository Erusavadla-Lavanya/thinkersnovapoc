# Deployment

> Last verified: 2026-12-15
> Sources: deploy/Dockerfile.backend, deploy/terraform/main.tf, deploy/terraform/variables.tf, deploy/terraform/outputs.tf, .github/workflows/deploy.yml, deploy/terraform/terraform.tfvars.example

## Backend image (`deploy/Dockerfile.backend`, build context = repo root)

Two stages on `node:20-slim` (+ openssl). Builder: `npm ci`, copy backend, **remove `.env`**, `prisma generate` with a dummy URL, `npm run build`. Runner: AWS Lambda Web Adapter 0.8.4 extension, `dist`, `node_modules`, `prisma`, `prisma.config.ts`; `PORT=4000`, `NODE_ENV=production`; `CMD node dist/main.js`.

## AWS (`deploy/terraform`, region variable default `ap-south-1`)

ECR repository; S3 bucket (website config, public access block, OAC bucket policy); IAM role for Lambda + basic execution + Cognito admin policy scoped to the pool/client; Lambda from the ECR image (`:latest`, 512 MB, 30 s, image changes ignored by Terraform); API Gateway HTTP API with a default route to Lambda; CloudFront with the S3 origin (default) and API Gateway origin for `/api/*` (no caching). Outputs: ECR URL, CloudFront domain and distribution id, bucket name, API URL, Lambda name.

`variables.tf` has no defaults for `database_url`, `cognito_domain`, `cognito_user_pool_id`, `cognito_client_id` (only regions default to `ap-south-1`); supply them with `-var` or a git-ignored `terraform.tfvars` (template `terraform.tfvars.example`). Lambda environment sets `TRUST_PROXY=2` (CloudFront + API Gateway hops) so rate limiting sees the client IP; behaviour on AWS: **NOT VERIFIED**.

No Terraform state files are in the repository. CI passes S3 backend config (`hrms-tfstate-<account id>`) at `terraform init`.

## CI (`.github/workflows/deploy.yml`)

On push to `main`: checkout, Node 20 (npm cache keyed on both lock files), Terraform 1.9.2, AWS credentials, verify secrets (`DATABASE_URL`, `COGNITO_CLIENT_ID`, `COGNITO_DOMAIN`, `COGNITO_USER_POOL_ID`; fails if any is missing), Terraform ECR init, build and push image, `terraform apply`, Prisma migrations (only with `RUN_SEED=true` for the seed), build frontend modules, upload to S3, update Lambda, invalidate CloudFront.

`npm ci` runs inside `backend/` (migrations) and `frontend/` (build). The workflow has not been run on GitHub: **NOT VERIFIED**.

## Manual local run

Backend: `npm install`, `npx prisma migrate deploy`, `npx prisma generate`, `npx prisma db seed`, `npm run start:dev`. Frontend: `npm install`, `npm run dev`, open http://localhost:3000.
