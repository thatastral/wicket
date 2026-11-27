# Architecture

One Next.js app runs as a service on a Fly.io Sprite. It serves the illustrated UI, the API, and the Keeper (the agent), which runs as a background loop in the same process. Every external API except Telegram goes through the **Sprites connector gateway**, so no provider keys live on the Sprite.

```
 Visitor browser ──voice/text──▶  /api/gate/:slug/submissions ──▶ Supabase (row + job)  ◀── audio on Sprite disk
                                                                      │
                     ┌──────────── Keeper worker (claim_jobs, retries, backoff) ────────────┐
                     │ transcribe ─▶ AssemblyAI connector                                    │
                     │ evaluate   ─▶ Gemini connector  → qualify | challenge | decline       │
                     │ (challenge answered) rule ─▶ Gemini → verdict, summary, urgency        │
                     │ notify     ─▶ AgentMail (email) · Telegram Bot API · Pushover connector│
                     └───────────────────────────────────────────────────────────────────────┘
 Owner review page ──respond──▶ email_visitor job ─▶ AgentMail reply in thread
 Visitor replies by email ─▶ AgentMail webhook ─▶ same submission thread ─▶ relay to owner (Telegram + email)
```

## Connectors (Sprites gateway)
| Connector | Used for | Code |
|---|---|---|
| Google Gemini | Criteria drafting, first reading, challenge question, final ruling, push urgency | `src/lib/server/gemini.ts`, `keeper.ts` |
| AssemblyAI | Speech to text for owner dictation, visitor case, challenge answer | `transcribe.ts` |
| Pushover | Agent-driven phone push; the Keeper's `urgency` sets priority | `channels.ts` |
| Supabase Database | All state and the durable job queue via PostgREST | `db.ts` |
| AgentMail | Owner notification email, visitor confirmation, reply loop | `channels.ts`, `api/webhooks/agentmail` |

`connectors.ts` routes a call to `<NAME>_GATEWAY_URL` when set (on the Sprite), else directly with a local key (dev only).

## Submission state machine
`received → transcribing → evaluating → (challenge → transcribing → deliberating) → surfaced | declined`
- `needs_text`: transcription gave up; the visitor types instead (`/api/submissions/:id/fallback`). Nothing is lost.
- `failed`: the Keeper couldn't rule after retries; the case is still escalated to the owner, unjudged.

## Reliability
- Submission row and audio are written **before** any processing. Work happens in `jobs` (Postgres), claimed with `FOR UPDATE SKIP LOCKED`; stale running jobs are reclaimed after 2 minutes.
- Retries with exponential backoff (5s → 5m, 5 attempts). Each notification channel has its own row and status.
- Rate limit: 5 submissions per visitor (hashed IP) per door per hour.
- Visitor text is wrapped as untrusted data; the Keeper never fetches links.

## API
| Method | Path | Who |
|---|---|---|
| POST | `/api/recipients` | create office (sets owner cookie, emails office key) |
| GET | `/api/session?r&k` | office key link → cookie |
| GET/PATCH | `/api/me` | owner profile, Pushover key |
| POST | `/api/me/criteria/draft` | owner speaks (audio) or types rules → Keeper drafts criteria |
| PUT | `/api/me/criteria` | save / approve criteria |
| GET | `/api/me/channels` | email / Telegram deep link / Pushover status |
| POST | `/api/me/publish` | open the door |
| GET | `/api/me/submissions?view=pile\|turned-away\|in-progress\|all` | inbox tray |
| GET | `/api/gate/:slug` | nameplate |
| POST | `/api/gate/:slug/submissions` | visitor case (multipart: name, email, audio or text) → `visitorToken` |
| GET | `/api/submissions/:id` (x-visitor-token) | poll state |
| POST | `/api/submissions/:id/challenge` | answer the challenge (audio or text) |
| POST | `/api/submissions/:id/fallback` | typed fallback when voice failed |
| GET/POST | `/api/review/:id?t=` | case file; respond / decline / defer |
| POST | `/api/webhooks/agentmail` | inbound visitor replies |
| POST | `/api/webhooks/telegram` | optional webhook mode |
| GET | `/api/health` | connector wiring + queue |

## Frontend
| Route | What it is |
|---|---|
| `/` | Landing: the live door scene as the hero |
| `/w/[slug]` | Visitor journey: door scene → knock → Keeper's office (3D) → slip → case (voice/typed) → challenge → stamp |
| `/w/demo` | Same journey with a scripted Keeper (no backend) |
| `/office` | Owner: setup (office, house rules by dictation, channels, publish), inbox tray, rules, channels, door. `?sample=1` for fixtures |
| `/review/[id]?t=` | Protected case file: summary, extracted fields, challenge Q&A, transcript, thread, reply / defer / decline |

Scenes live in `src/components/scenes/` (React Three Fiber + postprocessing). Paper UI in `src/components/visitor/paper.tsx`. Sound in `src/lib/sound.ts`, voice via `POST /api/voice`.
