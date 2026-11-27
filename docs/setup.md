# Setup

## 1. Accounts and connectors (one time)
1. Fly.io account (https://fly.io/app/sign-up?s=hacksgiving), then install and log in to the Sprites CLI:
   ```bash
   curl https://sprites.dev/install.sh | bash
   sprite login
   sprite create --skip-console wicket
   ```
2. Supabase project. Run `app/supabase/migrations/0001_init.sql` in the SQL editor. Copy the project URL and an `sb_secret_…` key.
3. In the Fly dashboard → Sprites → Connectors, connect: **Google Gemini**, **AssemblyAI**, **Pushover**, **Supabase Database**, **AgentMail**, **ElevenLabs**. Set each connection's access policy to allow the `wicket` sprite.
4. AgentMail: create an inbox (e.g. `wicket@agentmail.to`) and a webhook for `message.received` → `https://<sprite-url>/api/webhooks/agentmail`. Keep the signing secret.
5. Telegram: create a bot with @BotFather, keep the token and username.
6. ElevenLabs: the Keeper's designed voice id goes in `ELEVENLABS_VOICE_ID`.
7. Pushover: your user key (owners can also add their own in the app).

## 2. Find the gateway URLs (from inside the sprite)
```bash
sprite exec -- curl -s https://api.sprites.dev/v1/gateway/list
```
Put each `gateway_base_url` in `app/.env.sprite` (copy from `.env.example`). Leave the direct API keys empty on the Sprite.

## 3. Deploy
```bash
cd app && SPRITE=wicket ./scripts/deploy-sprite.sh
```
Then open `https://<sprite-url>/api/health`: every connector should read `gateway`.

## Local dev
`cp .env.example .env.local`, fill the direct keys, `pnpm dev`. The worker starts inside the dev server (`WICKET_WORKER=off` to disable).
