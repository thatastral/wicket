# Hacksgiving 2026 (Fly.io) — Wicket

- Link: https://fly.io/hacksgiving/
- Platform: Fly.io Sprites
- Dates: Mon Nov 23 – Sun Nov 29, 2026. Submissions close before **midnight PST Sun Nov 29**. Winners announced Tue Dec 1.
- Prizes: Grand Prize $2,500 · Second Place $1,500 · **The Weird Uncle Award $1,000** ("the strangest agent anyone builds") ← our target, while staying in the running for Grand.
- Judging criteria: not published. Judges from TypeSafe AI, Box, Fly.io, Pinecone, Ollama, Apify.
- Hard rules: built during the week; an **agent that runs on Fly.io Sprites using at least one Sprites connector**; one entry per developer; Fly.io account.
- Submit: link to code + demo + 1–2 sentence description via https://docs.google.com/forms/d/e/1FAIpQLSfZ_xearoDOSRXI3VjAbM4BJlObUdxSFO0SDwyZ8G6M2lapRQ/viewform
- Share: post on X / Bluesky / LinkedIn / Reddit with a short demo, tag @flydotio (video = bonus points, not scored).
- Starter code: none. Use `sprite` CLI + connectors gateway (`https://api.sprites.dev/v1/gateway/<provider>/<connection_id>/<path>`).

## Idea
Wicket — a voice-first, peculiar old gatekeeper agent that lives on a Sprite. Visitors knock on a recipient's illustrated door, plead their case out loud, answer one odd challenge from the keeper, and qualified cases get stamped and escalated (email + Telegram + Pushover). Full PRD: `docs/PRD.md`.

## Connectors used (Sprites gateway)
Google Gemini (reasoning) · AssemblyAI (transcription) · ElevenLabs (the Keeper's voice) · Supabase Database (state) · AgentMail (email notification + reply loop). Telegram via Bot API directly.
