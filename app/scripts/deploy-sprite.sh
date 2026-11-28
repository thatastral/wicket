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
COPYFILE_DISABLE=1 tar --exclude=node_modules --exclude=.next --exclude=.data --exclude='.env*' -czf "$TMP/wicket.tgz" .

echo "→ uploading to sprite $SPRITE"
run "mkdir -p $APP_DIR"
"$SP" file push -s "$SPRITE" "$TMP/wicket.tgz" /home/sprite/wicket.tgz
"$SP" file push -s "$SPRITE" .env.sprite "$APP_DIR/.env.production"

echo "→ installing and building on the sprite"
run "cd $APP_DIR && tar -xzf /home/sprite/wicket.tgz && corepack enable >/dev/null 2>&1 || true; cd $APP_DIR && npx -y pnpm@10 install --frozen-lockfile && npx -y pnpm@10 build"

echo "→ (re)starting the service on port 8080"
run "cat > $APP_DIR/start.sh <<'SH'
#!/usr/bin/env bash
cd /home/sprite/wicket
set -a; . ./.env.production; set +a
exec npx -y pnpm@10 start -p 8080
SH
chmod +x $APP_DIR/start.sh
if sprite-env services get wicket >/dev/null 2>&1; then sprite-env services restart wicket; else sprite-env services create wicket --cmd $APP_DIR/start.sh --http-port 8080 --duration 15s; fi"

"$SP" config update -s "$SPRITE" --url-auth public >/dev/null 2>&1 || true
"$SP" info -s "$SPRITE" | grep -i url || true
echo "✓ deployed. Check /api/health"
