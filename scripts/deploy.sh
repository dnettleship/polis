#!/usr/bin/env bash
# Builds Polis and publishes it to S3 + CloudFront with Terraform.
#
#   npm run deploy                  build, test, plan and ask before applying
#   npm run deploy -- --yes         apply without asking
#   npm run deploy -- --skip-tests  skip npm test
#   npm run deploy -- --destroy     tear everything down
#   npm run deploy -- --allow-dirty deploy uncommitted changes (normally refused)
#
# Pushes to main deploy automatically through GitHub Actions, so you rarely
# need to run this yourself.
#
# Needs terraform, the AWS CLI and AWS credentials (for example AWS_PROFILE).
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT=$(pwd)
INFRA="$ROOT/infra"

auto_approve=""
skip_tests=0
destroy=0
allow_dirty=0
for arg in "$@"; do
  case "$arg" in
    --yes|-y) auto_approve="-auto-approve" ;;
    --skip-tests) skip_tests=1 ;;
    --destroy) destroy=1 ;;
    --allow-dirty) allow_dirty=1 ;;
    -h|--help) sed -n '2,14p' "$0"; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

for tool in terraform aws node; do
  command -v "$tool" >/dev/null || { echo "Missing $tool on PATH." >&2; exit 1; }
done

# GitHub Actions deploys whatever is committed on main. A local deploy of
# uncommitted work would be overwritten by the next push, so refuse it.
if [[ $destroy == 0 && $allow_dirty == 0 && -z "${CI:-}" ]] && git rev-parse --git-dir >/dev/null 2>&1; then
  if [[ -n "$(git status --porcelain)" ]]; then
    echo "You have uncommitted changes. Commit and push to deploy through GitHub Actions," >&2
    echo "or pass --allow-dirty to deploy them from here anyway." >&2
    exit 1
  fi
fi

echo "==> Checking AWS credentials"
aws sts get-caller-identity --query Arn --output text

terraform -chdir="$INFRA" init -input=false -upgrade=false >/dev/null

if [[ $destroy == 1 ]]; then
  # Terraform reads the game file even when destroying, so make sure one exists.
  mkdir -p "$ROOT/dist"
  [[ -f "$ROOT/dist/index.html.gz" ]] || : >"$ROOT/dist/index.html.gz"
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
# Node's zlib, not the gzip command: macOS and Linux ship different gzip
# programs that compress differently. With the same compressor everywhere, an
# unchanged build gives the same file, so Terraform skips the upload.
node -e 'const fs=require("fs"),z=require("zlib");fs.writeFileSync(process.argv[1],z.gzipSync(fs.readFileSync("index.html"),{level:9}))' "$ROOT/dist/index.html.gz"
ls -lh index.html "$ROOT/dist/index.html.gz" | awk '{print "   " $5 "\t" $NF}'

echo "==> Applying Terraform"
terraform -chdir="$INFRA" apply -input=false $auto_approve

echo
echo "Polis is live at $(terraform -chdir="$INFRA" output -raw url)"
