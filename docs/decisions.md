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
- **Gemini is the fallback for everything (Nov 28).** Transcription: AssemblyAI first, Gemini listens if it fails (WebM re-wrapped to Ogg with ffmpeg, no re-encode). Thinking: `gemini-3.8-flash`, falling back to `gemini-3.1-flash-lite` when busy or retired (`gemini-2.5-flash` is closed to new users). Voice: Gemini TTS when ElevenLabs can't be reached through the connector.
- **Inbox polling instead of webhooks (Nov 28).** The AgentMail connector blocks webhook registration and single-message reads, so the worker lists received mail every 20s, keeps only threads that belong to a case, and reads them via the threads endpoint. Message ids are unique in the database, so a reply is filed once.
- **Gateways discovered at start (Nov 28).** No gateway URLs in config: the start script reads the Sprite's own connector list.
- **Notifications are idempotent (Nov 28).** A notify job checks the notification row first, so a retry never sends the same email twice.
- **Owner emails are short and quiet (Nov 28).** White page, system fonts, one brass rule, one button, no raw URLs (links sit behind buttons; the plain-text part keeps the URL for text-only clients). Subject is written by Gemini from the visitor's own strongest point ("Sam: open-source debugger for AI agents, 15 min ask"); the pulled quote is shown only if it appears verbatim in the transcript.
- **Addresses stay private until both sides have spoken (Nov 28).** Everything is relayed through wicketkeeper@agentmail.to. The owner sees a masked address (s•••@gmail.com) until they have replied and the visitor has answered by email; then the visitor's address is revealed on the case and in the relay email. The owner's address is never revealed by Wicket; they can share it in a reply if they choose.
- **Standing out in the inbox (Nov 28).** Sender name "Wicket Keeper". Owner notifications carry `X-Priority: 1` / `Importance: high` (Outlook shows "!", Apple Mail "!!"). Gmail ignores these and decides importance itself; the reliable attention channel is the Telegram ping. Next step for a logo next to the sender: a custom domain on AgentMail with DMARC + BIMI (Gmail also needs a VMC certificate).
