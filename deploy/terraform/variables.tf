variable "aws_region" {
  type        = string
  description = "AWS region for deployment"
  default     = "ap-south-1"
}

variable "database_url" {
  type        = string
  description = "PostgreSQL connection string (DATABASE_URL). Pass via TF_VAR_database_url or -var from CI secrets. Never commit a real value."
  sensitive   = true
}

variable "cognito_domain" {
  type        = string
  description = "Cognito Domain URL"
}

variable "cognito_region" {
  type        = string
  description = "Cognito User Pool Region"
  default     = "ap-south-1"
}

variable "cognito_user_pool_id" {
  type        = string
  description = "Cognito User Pool ID"
}

variable "cognito_client_id" {
  type        = string
  description = "Cognito App Client ID"
}
