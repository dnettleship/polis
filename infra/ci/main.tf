# IAM role that GitHub Actions assumes, through OIDC, to deploy Polis.
# No AWS keys are stored in GitHub. Only pushes to main in the repository
# can assume the role.
#
# Apply this once from your own machine (it needs IAM rights that the role
# itself does not have):
#
#   terraform -chdir=infra/ci init
#   terraform -chdir=infra/ci apply
#
# Then store the role ARN in the repository:
#
#   gh variable set AWS_ROLE_ARN --body "$(terraform -chdir=infra/ci output -raw role_arn)"

terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.70"
    }
  }

  backend "s3" {
    bucket         = "terraform-state-304707804854"
    key            = "polis/ci.tfstate"
    region         = "eu-west-2"
    dynamodb_table = "terraform-state-lock"
    encrypt        = true
  }
}

provider "aws" {
  region = "eu-west-2"

  default_tags {
    tags = {
      Project = "polis"
    }
  }
}

# GitHub signs the OIDC token's subject with this prefix. Repositories with
# immutable subjects include the owner and repository IDs, so a renamed or
# re-created repository can't reuse the role. Read it with:
#   gh api repos/OWNER/NAME/actions/oidc/customization/sub --jq .sub_claim_prefix
variable "github_subject_prefix" {
  type    = string
  default = "repo:dnettleship@276362776/polis@1498089821"
}

variable "github_branch" {
  type    = string
  default = "main"
}

locals {
  state_bucket = "terraform-state-304707804854"
  lock_table   = "terraform-state-lock"
}

data "aws_caller_identity" "current" {}

# The account already has GitHub's OIDC provider; it can only exist once.
data "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
}

data "aws_iam_policy_document" "trust" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [data.aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["${var.github_subject_prefix}:ref:refs/heads/${var.github_branch}"]
    }
  }
}

resource "aws_iam_role" "deploy" {
  name                 = "polis-github-deploy"
  description          = "Deploys Polis to S3 and CloudFront from GitHub Actions."
  assume_role_policy   = data.aws_iam_policy_document.trust.json
  max_session_duration = 3600
}

data "aws_iam_policy_document" "deploy" {
  statement {
    sid       = "TerraformState"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["arn:aws:s3:::${local.state_bucket}/polis/terraform.tfstate*"]
  }

  statement {
    sid       = "TerraformStateList"
    actions   = ["s3:ListBucket"]
    resources = ["arn:aws:s3:::${local.state_bucket}"]
  }

  statement {
    sid       = "TerraformLock"
    actions   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:DeleteItem", "dynamodb:DescribeTable"]
    resources = ["arn:aws:dynamodb:eu-west-2:${data.aws_caller_identity.current.account_id}:table/${local.lock_table}"]
  }

  statement {
    sid     = "SiteBucket"
    actions = ["s3:*"]
    resources = [
      "arn:aws:s3:::polis-site-${data.aws_caller_identity.current.account_id}",
      "arn:aws:s3:::polis-site-${data.aws_caller_identity.current.account_id}/*",
    ]
  }

  statement {
    sid = "Delivery"
    actions = [
      "cloudfront:*",
      "wafv2:*",
      "acm:*",
      "route53:GetHostedZone",
      "route53:ListResourceRecordSets",
      "route53:ChangeResourceRecordSets",
      "route53:GetChange",
      "pricingplanmanager:*",
    ]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "deploy" {
  name   = "deploy"
  role   = aws_iam_role.deploy.id
  policy = data.aws_iam_policy_document.deploy.json
}

output "role_arn" {
  value = aws_iam_role.deploy.arn
}
