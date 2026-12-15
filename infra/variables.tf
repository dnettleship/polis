variable "aws_region" {
  description = "Region for the S3 bucket that holds the game."
  type        = string
  default     = "eu-west-2"
}

variable "project_name" {
  description = "Prefix for resource names."
  type        = string
  default     = "polis"
}

variable "site_file" {
  description = "Gzipped game file to upload. scripts/deploy.sh creates it from index.html."
  type        = string
  default     = "../dist/index.html.gz"
}

variable "site_source" {
  description = "Uncompressed build that site_file was made from. Decides whether a new upload is needed."
  type        = string
  default     = "../index.html"
}

variable "domain_name" {
  description = "Optional custom domain, such as polis.example.com. Leave null to use the cloudfront.net address."
  type        = string
  default     = null
}

variable "hosted_zone_id" {
  description = "Route 53 hosted zone that holds domain_name. Required when domain_name is set."
  type        = string
  default     = null
}

variable "price_class" {
  description = "CloudFront price class: PriceClass_100 (Europe and North America), PriceClass_200 or PriceClass_All. Ignored on a flat-rate plan, which needs PriceClass_All."
  type        = string
  default     = "PriceClass_100"
}

variable "invalidate_on_deploy" {
  description = "Clear the CloudFront cache with the AWS CLI whenever the game file changes."
  type        = bool
  default     = true
}

variable "pricing_plan_tier" {
  description = "CloudFront flat-rate plan: FREE, PRO, BUSINESS or PREMIUM. null keeps pay-as-you-go. Change a tier in the CloudFront console."
  type        = string
  default     = "FREE"

  validation {
    condition     = var.pricing_plan_tier == null || contains(["FREE", "PRO", "BUSINESS", "PREMIUM"], coalesce(var.pricing_plan_tier, "FREE"))
    error_message = "pricing_plan_tier must be FREE, PRO, BUSINESS, PREMIUM or null."
  }
}

variable "rate_limit_per_5_minutes" {
  description = "Requests one IP may make in 5 minutes before WAF blocks it. A game load is one request. The minimum AWS allows is 10."
  type        = number
  default     = 50
}
