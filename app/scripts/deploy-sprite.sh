#!/usr/bin/env bash
# Deploy Wicket to a Fly.io Sprite.
# Usage: SPRITE=wicket ./scripts/deploy-sprite.sh   (expects .env.sprite next to package.json)
set -euo pipefail
SPRITE="${SPRITE:-wicket}"
APP_DIR="/home/sprite/wicket"
cd "$(dirname "$0")/.."

[ -f .env.sprite ] || { echo "Missing .env.sprite (copy .env.example and fill the *_GATEWAY_URL values)"; exit 1; }

echo "→ packing app"
TMP="$(mktemp -d)"
tar --exclude=node_modules --exclude=.next --exclude=.data --exclude='.env*' -czf "$TMP/wicket.tgz" .

echo "→ uploading to sprite $SPRITE"
sprite -s "$SPRITE" exec -- mkdir -p "$APP_DIR"
sprite -s "$SPRITE" file push "$TMP/wicket.tgz" /home/sprite/wicket.tgz
sprite -s "$SPRITE" file push .env.sprite "$APP_DIR/.env.production"

echo "→ installing and building on the sprite"
sprite -s "$SPRITE" exec -- bash -lc "cd $APP_DIR && tar -xzf /home/sprite/wicket.tgz && npx -y pnpm@10 install --frozen-lockfile && npx -y pnpm@10 build"

echo "→ (re)starting the service on port 8080"
sprite -s "$SPRITE" exec -- bash -lc "sprite-env services list | grep -q wicket && sprite-env services restart wicket || sprite-env services create wicket --cmd bash --args -lc,'cd $APP_DIR && exec npx pnpm@10 start -p 8080' --http-port 8080"

sprite -s "$SPRITE" url update --auth public >/dev/null 2>&1 || true
sprite -s "$SPRITE" info | grep -i url || true
echo "✓ deployed. Check /api/health"
