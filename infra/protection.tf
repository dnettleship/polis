# ---------------------------------------------------------------------------
# Protection against runaway costs.
#
# 1. A WAF web ACL that blocks any IP sending too many requests. A full game
#    load is a single request, so real players stay far below the limit.
# 2. A CloudFront flat-rate pricing plan. These plans never charge overage:
#    past the allowance, AWS slows delivery instead of billing. Every plan
#    needs its own web ACL, and the plan includes WAF at no extra charge.
#
# The AWS provider has no resource for pricing plans yet, so the subscription
# is made with the AWS CLI (scripts/pricing-plan.sh). Terraform cancels it
# before it destroys the distribution.
# ---------------------------------------------------------------------------

resource "aws_wafv2_web_acl" "site" {
  provider = aws.us_east_1
  name     = "${var.project_name}-site"
  scope    = "CLOUDFRONT"

  default_action {
    allow {}
  }

  rule {
    name     = "rate-limit-per-ip"
    priority = 0

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit                 = var.rate_limit_per_5_minutes
        evaluation_window_sec = 300
        aggregate_key_type    = "IP"
      }
    }

    visibility_config {
      sampled_requests_enabled   = true
      cloudwatch_metrics_enabled = true
      metric_name                = "${var.project_name}-rate-limit"
    }
  }

  visibility_config {
    sampled_requests_enabled   = true
    cloudwatch_metrics_enabled = true
    metric_name                = "${var.project_name}-site"
  }
}

resource "terraform_data" "pricing_plan" {
  count = var.pricing_plan_tier != null ? 1 : 0

  input = {
    script       = abspath("${path.module}/../scripts/pricing-plan.sh")
    tier         = var.pricing_plan_tier
    distribution = aws_cloudfront_distribution.site.arn
    web_acl      = aws_wafv2_web_acl.site.arn
  }

  provisioner "local-exec" {
    command = "bash '${self.input.script}' subscribe '${self.input.tier}' '${self.input.distribution}' '${self.input.web_acl}'"
  }

  provisioner "local-exec" {
    when    = destroy
    command = "bash '${self.input.script}' cancel '${self.input.distribution}'"
  }
}
