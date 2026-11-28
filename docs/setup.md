# Setup

## 1. Accounts and connectors (one time)
1. Fly.io account (https://fly.io/app/sign-up?s=hacksgiving), then install and log in to the Sprites CLI:
   ```bash
   curl https://sprites.dev/install.sh | bash
   sprite login
   sprite create --skip-console wicket
   ```
2. Supabase project. Run `app/supabase/migrations/0001_init.sql` in the SQL editor. Copy the project URL and an `sb_secret_…` key.
3. In the Fly dashboard → Sprites → Connectors, connect: **Google Gemini**, **AssemblyAI**, **Supabase Database** (project URL + `sb_secret_` key), **AgentMail** (an organization-wide key), **ElevenLabs**. On each connection set **Name Prefix = `wicket`** so the Sprite can use it. If a connector page hangs on "Loading connector…", open it under `/dashboard/personal/…` instead of the org slug.
4. AgentMail: the inbox `wicketkeeper@agentmail.to` is created by the app on first start if it doesn't exist. No webhook needed: the connector doesn't forward webhooks, so the worker polls the inbox every 20s and reads replies thread by thread.
5. Telegram: create a bot with @BotFather (ours is @WicketKeeperBot), keep the token and username.
6. ElevenLabs: the Keeper's designed voice id goes in `ELEVENLABS_VOICE_ID`. The Sprites ElevenLabs connector only forwards voice-agent endpoints, not text-to-speech, so live lines are spoken by Gemini TTS (`gemini-3.8-flash-tts`) unless you set a direct `ELEVENLABS_API_KEY` on the Sprite. Fixed lines are pre-recorded in `public/assets/voice/`.

## 2. Gateway URLs
Nothing to copy. `scripts/start-sprite.sh` runs `scripts/gateways.mjs`, which reads `https://api.sprites.dev/v1/gateway/list` from inside the Sprite and exports each `<NAME>_GATEWAY_URL`. `app/.env.sprite` only holds `APP_URL`, `WICKET_SECRET`, models, the inbox id and the Telegram token. Leave direct API keys empty.

## 3. Deploy
```bash
cd app && SPRITE=wicket ./scripts/deploy-sprite.sh            # full (includes ~50MB of 3D assets)
cd app && CODE_ONLY=1 SPRITE=wicket ./scripts/deploy-sprite.sh # code changes only
```
The tarball is streamed over `sprite exec --stdin` (the file API times out on large uploads). The service is `sprite-env services` "wicket" on port 8080; logs at `/.sprite/logs/services/wicket.log`. The Sprite also needs `ffmpeg` (`sudo apt-get install -y ffmpeg`) for the Gemini transcription fallback.

## 4. End-to-end check
```bash
cd app && BASE=https://wicket-b63id.sprites.app OWNER_EMAIL=… VISITOR_EMAIL=… node scripts/e2e.mjs          # strong plea → stamped
cd app && PLEA=vague BASE=… OWNER_EMAIL=… VISITOR_EMAIL=… node scripts/e2e.mjs                                # vague plea → challenge → stamped
```
Then open `https://<sprite-url>/api/health`: every connector should read `gateway`.

## Local dev
`cp .env.example .env.local`, fill the direct keys, `pnpm dev`. The worker starts inside the dev server (`WICKET_WORKER=off` to disable).
