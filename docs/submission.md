# Submission: Fly.io Hacksgiving 2026

- **Form:** https://docs.google.com/forms/d/e/1FAIpQLSfZ_xearoDOSRXI3VjAbM4BJlObUdxSFO0SDwyZ8G6M2lapRQ/viewform
- **Deadline:** 11:59 PM Pacific, Sunday 29 November 2026. Winners are announced Tuesday 1 December.
- **Target:** The Weird Uncle Award.
- **Status:** the form is filled in a Chrome tab but **not submitted**.

## Before submitting

- [ ] Make the repo public: https://github.com/thatastral/wicket (it is private now).
- [ ] Post on X, Bluesky, LinkedIn or Reddit tagging **@flydotio**, with the film attached. Paste that post's link into the form.
- [ ] Upload the launch film (YouTube unlisted or Loom), then replace `[video link]` in the last answer. File: `video/exports/wicket-launch-rainy.mp4`
- [ ] Friends test the live app at https://wicket-b63id.sprites.app (see "For testers" below).
- [ ] Final check, then submit.

## Answers (copy and paste)

**Your name**
Emmanuel Ibinola

**Email address**
ibinoola@gmail.com

**The email on your Fly.io account, if it's different from the one above**
_(leave blank; ibinoola@gmail.com is the Fly account)_

**What is your agent called?**
Wicket

**What does your agent do? A sentence or two is perfect.**
The Keeper is an AI agent that guards your door. Visitors knock and plead their case out loud; he hears them, asks one pointed question and rules, then sends the worthy cases to your inbox and a pinned Telegram ping, and writes the rest a polite "not today" with his reasons.

**Which Sprites connector (or connectors) did you use?**
Google Gemini, AssemblyAI, Supabase Database and AgentMail (4 Sprites connectors; no API keys live on the Sprite). The Keeper's voice lines were recorded once with ElevenLabs and ship as audio files, so visits cost no voice credits.

**Link to your code**
https://github.com/thatastral/wicket

**Link to your demo**
https://wicket-b63id.sprites.app (try a door at https://wicket-b63id.sprites.app/w/demo)

**Link to your post on X, Bluesky, LinkedIn, or Reddit (the one where you tagged @flydotio)**
_(your post link)_

**Is there anything else you'd like the judges to know?**
Built for the Weird Uncle Award. The Keeper is the agent, and he lives on one Fly.io Sprite. He hears visitors (AssemblyAI), asks one question and rules (Gemini), keeps his ledger (Supabase) and writes to both sides from his own inbox (AgentMail), all through Sprites connectors, so no API keys live on the Sprite. His voice lines were recorded once with ElevenLabs.

Under the theatre the plumbing is real: every case runs through a durable Postgres job queue with retries, every visitor gets an email with his reasons (and what to improve on a "not today"), owner and visitor replies share one email thread, and addresses stay private until both sides have spoken.

The look changed late: the final arcade-noir UI (chunky outlines, a lit wicket door for the I in WICKET) replaced a darker film-noir first pass. That first UI is kept on the `ui-v1-noir` branch (tag `v1-noir-ui`) if you want to see the progression. Launch film: [video link]

## Draft social post (tag @flydotio)

> Busy people get knocked on all day. So I built them a smaller door.
>
> Meet the Keeper: an AI agent on a @flydotio Sprite who guards your door. Visitors plead their case out loud, he asks one question, then rules. The ones that matter reach you by email and a pinned Telegram ping. Everyone else gets his notes.
>
> He hears with AssemblyAI, thinks with Gemini, keeps his ledger in Supabase and writes with AgentMail, all through Sprites connectors. #Hacksgiving
>
> Knock: https://wicket-b63id.sprites.app/w/demo

## For testers

- **Demo door** (no account needed, scripted Keeper): https://wicket-b63id.sprites.app/w/demo
- **Your own door:** https://wicket-b63id.sprites.app/office. Name your door, speak your rules, connect Telegram, then share `/w/<your-name>`.
- **Live case:** knock on your own door from another browser or phone, speak a short case, and answer the Keeper's question with a proof link. Within about a minute you get an email from "Wicket Keeper" (signed by the Keeper, Wicket's AI agent) and, if connected, a pinned Telegram message from him.
- **Report** anything that breaks: the page, what you did, and what you saw.
