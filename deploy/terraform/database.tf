# --- PostgreSQL database (Amazon RDS) ---
# Smallest instance class, single AZ, 20 GB. It is billed while it runs unless the AWS account has
# free-tier hours or credits left.

# Letters and digits only, so the password needs no escaping in the connection string.
resource "random_password" "db" {
  length  = 32
  special = false
}

# The Lambda is not in a VPC (a VPC would need a paid NAT gateway to reach Cognito), and migrations run
# from GitHub, so neither has a fixed IP and the port has to be open. Access is protected by the generated
# password and forced TLS. For real customer data, move the Lambda and database into private subnets.
resource "aws_security_group" "db" {
  name        = "hrms-db-${random_id.bucket_suffix.hex}"
  description = "PostgreSQL access for the HRMS backend"

  ingress {
    description = "PostgreSQL (TLS and password required)"
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_parameter_group" "db" {
  name   = "hrms-postgres16-${random_id.bucket_suffix.hex}"
  family = "postgres16"

  parameter {
    name  = "rds.force_ssl"
    value = "1"
  }
}

resource "aws_db_instance" "db" {
  identifier     = "hrms-db-${random_id.bucket_suffix.hex}"
  engine         = "postgres"
  engine_version = "16"
  instance_class = "db.t4g.micro"

  allocated_storage = 20
  storage_type      = "gp2"
  storage_encrypted = true

  db_name  = "hrms"
  username = "hrms_admin"
  password = random_password.db.result

  parameter_group_name   = aws_db_parameter_group.db.name
  vpc_security_group_ids = [aws_security_group.db.id]
  publicly_accessible    = true
  multi_az               = false

  # AWS free-plan accounts allow only a short backup retention.
  backup_retention_period = 1

  # Protects the data: turn deletion_protection off first to remove the database on purpose.
  deletion_protection       = true
  skip_final_snapshot       = false
  final_snapshot_identifier = "hrms-db-final-${random_id.bucket_suffix.hex}"
}

locals {
  database_url = "postgresql://${aws_db_instance.db.username}:${random_password.db.result}@${aws_db_instance.db.endpoint}/${aws_db_instance.db.db_name}?schema=public&sslmode=require"
}

output "database_url" {
  value       = local.database_url
  description = "PostgreSQL connection string, used by CI for migrations and the seed"
  sensitive   = true
}
