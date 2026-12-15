#!/usr/bin/env bash
# Builds Polis and publishes it to S3 + CloudFront with Terraform.
#
#   npm run deploy                  build, test, plan and ask before applying
#   npm run deploy -- --yes         apply without asking
#   npm run deploy -- --skip-tests  skip npm test
#   npm run deploy -- --destroy     tear everything down
#
# Needs terraform, the AWS CLI and AWS credentials (for example AWS_PROFILE).
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT=$(pwd)
INFRA="$ROOT/infra"

auto_approve=""
skip_tests=0
destroy=0
for arg in "$@"; do
  case "$arg" in
    --yes|-y) auto_approve="-auto-approve" ;;
    --skip-tests) skip_tests=1 ;;
    --destroy) destroy=1 ;;
    -h|--help) sed -n '2,10p' "$0"; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

for tool in terraform aws node gzip; do
  command -v "$tool" >/dev/null || { echo "Missing $tool on PATH." >&2; exit 1; }
done

echo "==> Checking AWS credentials"
aws sts get-caller-identity --query Arn --output text

terraform -chdir="$INFRA" init -input=false -upgrade=false >/dev/null

if [[ $destroy == 1 ]]; then
  # Terraform reads the game file even when destroying, so make sure one exists.
  mkdir -p "$ROOT/dist"
  [[ -f "$ROOT/dist/index.html.gz" ]] || gzip -c /dev/null >"$ROOT/dist/index.html.gz"
  terraform -chdir="$INFRA" destroy $auto_approve
  exit 0
fi

[[ -d node_modules ]] || { echo "==> Installing dependencies"; npm ci; }

echo "==> Building"
npm run build

if [[ $skip_tests == 0 ]]; then
  echo "==> Running simulation tests"
  npm test
fi

echo "==> Compressing index.html"
mkdir -p "$ROOT/dist"
# -n leaves out the timestamp so an unchanged build gives the same file and no upload.
gzip -9 -n -c index.html >"$ROOT/dist/index.html.gz"
ls -lh index.html "$ROOT/dist/index.html.gz" | awk '{print "   " $5 "\t" $NF}'

echo "==> Applying Terraform"
terraform -chdir="$INFRA" apply -input=false $auto_approve

echo
echo "Polis is live at $(terraform -chdir="$INFRA" output -raw url)"
