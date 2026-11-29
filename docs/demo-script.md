# Demo script (about 90 seconds)

The story: **the Keeper is an AI agent that guards your door.** He hears visitors (AssemblyAI), asks one question and rules (Gemini), keeps his ledger (Supabase) and writes to both sides (AgentMail), all through Sprites connectors on one Fly.io Sprite. His voice lines were pre-recorded with ElevenLabs.

1. **Landing** (`/`): the rainy alley, the arcade-noir WICKET wordmark with its lit door for an I. "Everyone can reach you. So nobody really can."
2. **Knock** on the demo door (`/w/demo` or a real one). Three knocks, the wicket opens. *"Ah. A visitor. Do come in."*
3. **Meet the Keeper.** He sits under his lamp. Say it plainly: this is the agent, running on a Fly.io Sprite.
4. **Make your case aloud.** Words land on the notepad as you speak (AssemblyAI).
5. **One question.** The Keeper leans in and asks one pointed question in his own voice (Gemini picks it; the line is pre-recorded).
6. **The ruling.** The stamp comes down. "A reading is promised. A reply isn't."
7. **Word arrives.** The owner's email (jade button, signed by the Keeper) and the pinned Telegram ping (🔔 when he marks it urgent). The visitor gets his own email with the Keeper's reasons.
8. **The owner's side** (`/office`): the case file with his reasons; reply, and it lands in the visitor's email thread.
9. **Under the hood:** one Sprite, four Sprites connectors (Gemini, AssemblyAI, Supabase, AgentMail), a durable job queue, nothing dropped. `/api/health` shows every connector as `gateway`.

Optional aside: the first UI was darker film noir. It lives on branch `ui-v1-noir` (tag `v1-noir-ui`) to show how the look evolved.

## Launch film (Nov 28)
`video/exports/wicket-launch-rainy.mp4` (45 s, 1080p30, -15.6 LUFS). Rebuild with `cd video && python3 build.py`.
Beats: three knocks on black, notifications stacking up, "Everything is NOISE.", the rain-lit door, KNOCK, the Keeper LISTENS, ONE QUESTION, THE RULING, WORD ARRIVES (real Gmail and pinned Telegram), tech line, WICKET wordmark. Narrated by the Keeper (ElevenLabs "Wicket Old Man"). Music: Pixabay "Rainy City Jazz Noir" (KonstantinPazuzuStudio) or "Mysterious Investigator" (Rockot).
