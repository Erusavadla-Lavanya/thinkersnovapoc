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

On push to `main` (or a manual run), three jobs. `concurrency` makes sure only one deploy runs at a time.

1. **build-frontend** (no AWS access, runs in parallel with job 2): Node 22, `npm ci`, the 4 remotes built in parallel, then the host; `dist` folders uploaded as an artifact.
2. **deploy-backend**: checks the required secrets (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `DATABASE_URL`, `COGNITO_CLIENT_ID`, `COGNITO_DOMAIN`, `COGNITO_USER_POOL_ID`) and names any that are missing. Then:
   - AWS credentials, Terraform 1.9.2 from the CLI zip, one `terraform init` (S3 state bucket), and the ECR repository first
   - Image build with `docker buildx`, using a layer cache stored in ECR (`hrms-backend-api:buildcache`). Provenance and SBOM are off and the pushed manifest type is checked, because Lambda rejects image indexes ("media type ... is not supported")
   - `terraform apply` (variables via `TF_VAR_*`)
   - `prisma migrate deploy`, run inside the new image (no second `npm ci`)
   - Seed only with `RUN_SEED=true`
   - Lambda code and environment update
3. **deploy-frontend**: downloads the artifact, runs the S3 syncs in parallel, invalidates CloudFront.

All actions run on Node 24: `checkout@v5`, `setup-node@v5`, `configure-aws-credentials@v6`, `upload-artifact`/`download-artifact@v6`. Terraform and the ECR login use the CLI.

Expected time is about 3–4 minutes on a warm cache, mostly job 2. The first run is slower (cold Docker cache, and creating CloudFront can take 5+ minutes).

`.dockerignore` limits the build context to `backend/` and keeps `.env` files out of image and cache layers.

"Could not load credentials from any providers" means the `AWS_*` secrets are missing or empty. They must be **repository** secrets (Settings → Secrets and variables → Actions).

The workflow has not been run on GitHub since this change: **NOT VERIFIED**. The Docker build was not run locally either (Docker is not installed).

## Manual local run

Backend: `npm install`, `npx prisma migrate deploy`, `npx prisma generate`, `npx prisma db seed`, `npm run start:dev`. Frontend: `npm install`, `npm run dev`, open http://localhost:3000.
