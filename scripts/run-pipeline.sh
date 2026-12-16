#!/usr/bin/env bash
set -euo pipefail

export PATH="/home/coulson/.nvm/versions/node/v24.14.1/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
export HTTP_PROXY="http://127.0.0.1:7890"
export HTTPS_PROXY="http://127.0.0.1:7890"
export NODE_USE_ENV_PROXY=1
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$BASE_DIR"

echo "[$(date '+%F %T')] Starting AI-Lab pipeline..."
node scripts/fetch-candidates.mjs
node scripts/enrich-zh.mjs --limit 8
node scripts/translate-full.mjs --limit 16
node 生成.cjs
node scripts/sync-gdrive.mjs || echo "Google Drive sync failed (local build preserved)"

if [ -f "$BASE_DIR/仅本地预览" ]; then
  echo "Local preview only. Skipping Cloudflare deploy."
  exit 0
fi

if [ -f "$BASE_DIR/cloudflare/cloudflare.config.ts" ] && [ -x "$BASE_DIR/cloudflare/node_modules/.bin/cf" ]; then
  if (cd "$BASE_DIR/cloudflare" && ./node_modules/.bin/cf auth whoami >/dev/null 2>&1); then
    echo "[$(date '+%F %T')] Deploying to Cloudflare..."
    (cd "$BASE_DIR/cloudflare" && ./node_modules/.bin/cf deploy) || echo "Cloudflare deploy failed (local build preserved)"
  fi
fi

echo "[$(date '+%F %T')] Pipeline finished."
