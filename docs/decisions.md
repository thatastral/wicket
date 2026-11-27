# Decisions

- **2026-11-27 Target the Weird Uncle Award.** The agent is a character (the Keeper), not a chatbot. Grand Prize still in reach because the flow is complete end to end.
- **One process on the Sprite.** Next.js serves UI + API, and the worker loop runs in `instrumentation.ts`. Simplest thing that survives restarts (a Sprite service auto-restarts on boot).
- **Everything through connectors where one exists.** Gemini, AssemblyAI, Pushover, Supabase Database, AgentMail. Telegram has no connector, so it uses the Bot API directly (per PRD).
- **PostgREST over fetch, not supabase-js,** so the same code works through the Supabase connector gateway and directly.
- **AgentMail over Resend for email.** The Resend connector only forwards sending; AgentMail gives threads + inbound webhooks, which the reply loop needs.
- **Durable Postgres job queue** (`claim_jobs` with `SKIP LOCKED`) instead of in-memory queues: persist before process, retry with backoff, never drop.
- **Owner auth = office key** (random token, stored hashed, set as httpOnly cookie, emailed as a link). No passwords for the MVP. Review links carry a per-submission token. The raw review URL is kept in `kv` so notification retries can resend it.
- **Telegram long polling** by default: no webhook setup, works locally and on the Sprite.
- **Transcription is batch, not streaming:** the connector proxies HTTP, not WebSockets. Live words on the notepad come from the browser's speech recognition where available; AssemblyAI is the record of truth.
