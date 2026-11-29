# Progress log
Newest first. Mirror status changes to the Notion tracker.

## 2026-11-28
- Dropped Pushover (Telegram carries urgency). Gemini added as fallback for transcription, reasoning and voice.
- Live on a Sprite: https://wicket-b63id.sprites.app. Connectors: Gemini, AssemblyAI, Supabase Database, AgentMail, ElevenLabs (Name Prefix `wicket`). Supabase project `wicket` (Argus paused to free a slot). Inbox wicketkeeper@agentmail.to. Bot @WicketKeeperBot.
- End-to-end tested live with spoken (WebM/Opus) recordings: strong plea → transcribed → stamped (score 95) → owner + visitor emails → owner reply in thread → visitor email reply polled, filed and relayed to owner. Vague plea → Keeper's challenge question → spoken answer → stamped (82).
- Fixed on the way: notifications table lacked `updated_at` (emails sent, status not saved); AgentMail connector blocks webhooks and single-message reads (now polls threads); large uploads time out (now streamed).
- Not yet tested live: Telegram ping (needs the owner to press Start in the bot from the office), declined path, phone browsers.

## 2026-11-27
- Read rules: agent on a Sprite + ≥1 connector; deadline midnight PST Sun Nov 29. Target: The Weird Uncle Award ($1,000).
- Backend built in `app/` (Next.js 16): Keeper agent (Gemini), AssemblyAI transcription, durable Postgres job queue with retries, email/Telegram escalation, AgentMail reply loop, protected review API. Builds clean.
- Pushed to private repo github.com/thatastral/wicket (commit 5a99f2f).
- Design agent started on the illustrated UI in Claude Design (awaiting review).
- Blocked on accounts/keys: Sprite login, Supabase project, connectors in the Fly dashboard, Telegram bot, AgentMail inbox.

## 2026-11-27 (evening)
- v1 Claude Design UI rejected (generic). Rebuilt the whole front end as a cinematic noir short in three.js: door alley hero, Keeper's office with silhouette Keeper, paper UI.
- New type system, new logo, no loading leader, tighter pacing, unmissable knock button.
- Visitor flow complete (demo + live API); owner office complete (setup, dictated rules, channels, tray, case file); landing page; styled 404.
- Real Pixabay SFX trimmed with ffmpeg; Keeper voice chosen: "Wicket Old Man" (ElevenLabs uxJ6DrOhKIiHQsbp347v).
- Still needed from you: accounts/connectors for the live backend, voice pick, public repo before submission.

## 2026-11-29
- Fixed the visitor flow from tester feedback: synced recorded voice (no runtime TTS, no narrator), scrollable transcript, required proof link on the answer, the answer shown after stage 2 (not the first plea), waiting jazz with one "Patience" line, glass thinking panel, quieter clock, "case filed, you can leave" screen, Try again on "Not today", visitor feedback emails for both outcomes, proof link on the owner's case file and email. Mobile: challenge card fits and scrolls on phones.
- Mobile and desktop parity pass (from the mobile audit): landing door centred on portrait screens; papers sit above the on-screen keyboard and scroll instead of clipping; iPhone safe areas; office nav on its own row on phones; case-file Keeper panel shown on every screen; rule fields grow to show the whole rule; 44px tap targets; 13px minimum body text; door loader shows progress; subtitle hidden during the question on every screen (the card shows it).
- Speed: scene textures 54.7MB → 14.5MB (512px, q72), waiting jazz 1.2MB → 0.6MB, week-long cache on /assets, office scene preloads while the visitor is at the door. Keeper's first reading on gemini-3.1-flash-lite (main model as backup), AssemblyAI polled every 0.5s. Live: question in 12s (was 23s), ruling in 17.5s (was 33s).
- Copy: "Surfaced" stamp → "Granted"; clearer labels (Inbox, Alerts, For you, In progress, All, Continue, Submit my case, Type it instead).

## 2026-11-29 (night)
- Direction C (arcade noir) rolled out everywhere: visitor flow, office, landing (with FAQ), 404, emails, Telegram text, OG image/video, favicon and app icons, docs. New logo (Lilita wordmark, lit wicket door as the I). Old UI kept on branch `ui-v1-noir` / tag `v1-noir-ui`.
- Story: the Keeper is the AI agent. Hackathon/tech mentions kept to the landing footer, one FAQ answer, the film end card, README and submission docs.
- Launch film re-cut as `video/exports/wicket-launch-c.mp4` (VHS opening, new UI, Keeper lower-third). v1 kept as `wicket-launch-v1-noir.mp4`.
- Deployed and verified live: e2e plea → question (12s) → ruling, owner and visitor emails sent.
