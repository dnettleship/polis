terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.70"
    }
  }

  # State is kept locally in infra/terraform.tfstate by default. To share it,
  # create a bucket and uncomment this block, then run `terraform init -migrate-state`.
  # backend "s3" {
  #   bucket = "my-terraform-state"
  #   key    = "polis/terraform.tfstate"
  #   region = "eu-west-2"
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project = var.project_name
    }
  }
}

# CloudFront only accepts certificates from us-east-1.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  default_tags {
    tags = {
      Project = var.project_name
    }
  }
}
