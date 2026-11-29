#!/usr/bin/env bash
# Deploy Wicket to a Fly.io Sprite.
# Usage: SPRITE=wicket ./scripts/deploy-sprite.sh   (expects .env.sprite next to package.json)
set -euo pipefail
SPRITE="${SPRITE:-wicket}"
SP="${SPRITE_BIN:-$(command -v sprite || echo "$HOME/.local/bin/sprite")}"
APP_DIR="/home/sprite/wicket"
cd "$(dirname "$0")/.."

[ -f .env.sprite ] || { echo "Missing .env.sprite (copy .env.example and fill the *_GATEWAY_URL values)"; exit 1; }

run() { "$SP" exec -s "$SPRITE" --no-stdin -- bash -lc "$1"; }

echo "→ packing app"
TMP="$(mktemp -d)"
# CODE_ONLY=1 skips public/assets (the 3D models and textures), which rarely change.
EXTRA=(); [ "${CODE_ONLY:-0}" = 1 ] && EXTRA=(--exclude=./public/assets)
COPYFILE_DISABLE=1 tar --exclude=node_modules --exclude=.next --exclude=.data --exclude='.env*' ${EXTRA[@]+"${EXTRA[@]}"} -czf "$TMP/wicket.tgz" .
ls -lh "$TMP/wicket.tgz" | awk '{print "  package:", $5}'

echo "→ uploading to sprite $SPRITE"
# Streamed over exec: the file API times out on the ~50MB of 3D assets.
"$SP" exec -s "$SPRITE" --stdin -- bash -c "mkdir -p $APP_DIR && tar -xzf - -C $APP_DIR" < "$TMP/wicket.tgz"
"$SP" exec -s "$SPRITE" --stdin -- bash -c "umask 077 && cat > $APP_DIR/.env.production" < .env.sprite

echo "→ installing and building on the sprite"
run "cd $APP_DIR && rm -rf .next && npx -y pnpm@10 install --frozen-lockfile && npx -y pnpm@10 build"

echo "→ (re)starting the service on port 8080"
run "if sprite-env services get wicket >/dev/null 2>&1; then sprite-env services restart wicket; else sprite-env services create wicket --cmd $APP_DIR/scripts/start-sprite.sh --http-port 8080 --duration 15s; fi"

"$SP" config update -s "$SPRITE" --url-auth public >/dev/null 2>&1 || true
"$SP" info -s "$SPRITE" | grep -i url || true
echo "✓ deployed. Check /api/health"
