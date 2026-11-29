# Wicket

**A peculiar little way to get someone's attention.** Built for Fly.io Hacksgiving 2026.

Wicket is a voice-first gatekeeper agent that lives on a Fly.io Sprite. Visitors knock on a person's illustrated door, plead their case out loud, and answer one pointed question from the Keeper, a fussy old bureaucrat with a rubber stamp. Cases that fit the owner's own spoken rules are stamped and escalated by email and Telegram, with a 🔔 when the Keeper rates a case urgent. Replies flow back by email in one thread.

- Agent runtime: Fly.io Sprite (one Next.js service + in-process worker)
- Sprites connectors: Google Gemini, AssemblyAI, Supabase Database, AgentMail (the Keeper's voice is pre-recorded with ElevenLabs)
- Docs: [`docs/`](docs) · App: [`app/`](app) · PRD: [`docs/PRD.md`](docs/PRD.md)

Status: backend complete; illustrated UI in design review.
