# Decisions

- **2026-11-27 Target the Weird Uncle Award.** The agent is a character (the Keeper), not a chatbot. Grand Prize still in reach because the flow is complete end to end.
- **One process on the Sprite.** Next.js serves UI + API, and the worker loop runs in `instrumentation.ts`. Simplest thing that survives restarts (a Sprite service auto-restarts on boot).
- **Everything through connectors where one exists.** Gemini, AssemblyAI, ElevenLabs, Supabase Database, AgentMail. Telegram has no connector, so it uses the Bot API directly (per PRD).
- **PostgREST over fetch, not supabase-js,** so the same code works through the Supabase connector gateway and directly.
- **AgentMail over Resend for email.** The Resend connector only forwards sending; AgentMail gives threads + inbound webhooks, which the reply loop needs.
- **Durable Postgres job queue** (`claim_jobs` with `SKIP LOCKED`) instead of in-memory queues: persist before process, retry with backoff, never drop.
- **Owner auth = office key** (random token, stored hashed, set as httpOnly cookie, emailed as a link). No passwords for the MVP. Review links carry a per-submission token. The raw review URL is kept in `kv` so notification retries can resend it.
- **Telegram long polling** by default: no webhook setup, works locally and on the Sprite.
- **Transcription is batch, not streaming:** the connector proxies HTTP, not WebSockets. Live words on the notepad come from the browser's speech recognition where available; AssemblyAI is the record of truth.
- **2026-11-27 Scenes in three.js, not a design canvas or Spline.** What's approved is what ships, CC0 Poly Haven models and textures, no credit spend. Spline's bridge would only have been us writing code into another tool.
- **Noir art direction:** one key light per shot, one accent (neon oxblood) against sodium lamplight, film grain, gate weave, letterbox. The Keeper is never more than a silhouette with spectacle glints: no uncanny character model.
- **Type:** Big Shoulders Display (titles), Bodoni Moda italic (flourishes), Libre Caslon Text (reading), Cutive Mono (typed forms). All OFL.
- **Logo:** a great arched gate with a small lit door ajar and a wedge of light; the wordmark draws the I as that door.
- **Pacing:** no loading leader. Picture fades up in 0.9s, title holds ~2s, knock prompt live at 2.4s; knock → open 0.9s → inside at 3s.
- **Voice:** ElevenLabs for the Keeper only (via connector, cached per line on the Sprite). The voice endpoint only speaks allowlisted lines or a submission's own Keeper lines, so it can't be used as free TTS.
- **Sound effects:** real recordings from Pixabay, trimmed and loudness-matched with ffmpeg. Ambience starts on the first gesture (autoplay rules).
- **Demo door (`/w/demo`) and sample office (`/office?sample=1`)** run with scripted data so the experience can be shown before the backend accounts exist.

- **Pushover dropped (Nov 28).** A phone push app is one more install for the owner. Telegram already gives an instant ping, and it carries a 🔔 when the Keeper rates a case urgent, so the agent still decides how loud it is.
