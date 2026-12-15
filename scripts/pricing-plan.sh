#!/usr/bin/env bash
# Subscribes a CloudFront distribution to a flat-rate pricing plan, or cancels
# its plan. Terraform runs this from infra/protection.tf.
#
#   pricing-plan.sh subscribe FREE <distribution-arn> <web-acl-arn>
#   pricing-plan.sh cancel <distribution-arn>
set -euo pipefail

ppm() { aws pricing-plan-manager --region us-east-1 "$@"; }

# Prints "<subscription-arn> <etag> <tier>" for the distribution's live plan, if any.
find_plan() {
  ppm list-subscriptions --output text \
    --query "subscriptionSummaries[?contains(resourceArns, '$1') && status != 'CANCELLED'].[arn, eTag, planTier] | [0]"
}

case "${1:-}" in
  subscribe)
    tier=$2 distribution=$3 web_acl=$4
    read -r arn _ current <<<"$(find_plan "$distribution")"
    if [[ $arn != None ]]; then
      if [[ $current != "$tier" ]]; then
        echo "Distribution is already on the $current plan. Change it in the CloudFront console." >&2
        exit 1
      fi
      echo "Already on the $tier plan: $arn"
      exit 0
    fi
    ppm create-subscription --plan-family CloudFront --plan-tier "$tier" \
      --resource-arns "$distribution" "$web_acl" \
      --query 'subscription.[arn, planTier, status]' --output text
    ;;
  cancel)
    distribution=$2
    read -r arn etag _ <<<"$(find_plan "$distribution")"
    if [[ $arn == None ]]; then
      echo "No plan to cancel."
      exit 0
    fi
    ppm cancel-subscription --arn "$arn" --if-match "$etag" >/dev/null
    echo "Cancelled $arn. The distribution is back on pay-as-you-go."
    ;;
  *)
    sed -n '2,7p' "$0" >&2
    exit 2
    ;;
esac
