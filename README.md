# Wicket

**Only what matters gets through.** Built for Fly.io Hacksgiving 2026.

Wicket's Keeper is an AI agent that guards your door. Visitors knock on your door, plead their case out loud and answer one pointed question. The Keeper rules on it against your own spoken rules: cases that pass reach you by email and a pinned Telegram ping (with a 🔔 when he rates one urgent), and everyone else gets his reasons and how to make a stronger case. Replies flow back by email in one thread, and addresses stay private until both sides have spoken.

How the Keeper works, all through Sprites connectors on one Fly.io Sprite:

- **Hears** visitors with AssemblyAI
- **Asks one question and rules** with Google Gemini
- **Keeps his ledger** in Supabase (cases plus a durable job queue with retries)
- **Writes to both sides** from his own AgentMail inbox

His voice lines were pre-recorded with ElevenLabs, so a visit costs no voice credits.

The look is "arcade noir": chunky outlined panels, jade buttons and a WICKET wordmark whose I is a small lit door. The first, darker film-noir UI is kept on branch `ui-v1-noir` (tag `v1-noir-ui`) to show the progression.

- Live: https://wicket-b63id.sprites.app (demo door: `/w/demo`)
- Docs: [`docs/`](docs) · App: [`app/`](app) · PRD: [`docs/PRD.md`](docs/PRD.md) · Credits: [`app/public/assets/CREDITS.md`](app/public/assets/CREDITS.md)
