#!/usr/bin/env bash
# The Sprite service entrypoint: load settings, find the connector gateways, start Next on 8080.
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env.production; set +a
eval "$(node scripts/gateways.mjs)"
mkdir -p "$DATA_DIR"
exec npx -y pnpm@10 start -p 8080
