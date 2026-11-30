# Submission: Fly.io Hacksgiving 2026

- **Form:** https://docs.google.com/forms/d/e/1FAIpQLSfZ_xearoDOSRXI3VjAbM4BJlObUdxSFO0SDwyZ8G6M2lapRQ/viewform
- **Deadline:** 11:59 PM Pacific, Sunday 29 November 2026. Winners are announced Tuesday 1 December.
- **Target:** The Weird Uncle Award.
- **Status:** the form is filled in a Chrome tab but **not submitted**.

## Before submitting

- [ ] Make the repo public: https://github.com/thatastral/wicket (it is private now).
- [ ] Post on X, Bluesky, LinkedIn or Reddit tagging **@flydotio**, with the film attached. Paste that post's link into the form.
- [ ] Upload the launch film (YouTube unlisted or Loom), then replace `[video link]` in the last answer. File: `video/exports/wicket-launch-c.mp4`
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
Wicket (The Keeper)

**What does your agent do? A sentence or two is perfect.**
Wicket puts an AI agent, the Keeper, between you and the noise. Anyone who wants your attention has to knock and plead their case out loud; he asks one pointed question about why they need you, then rules: worthy cases reach your inbox and Telegram, and everyone else gets his reasons.

**Which Sprites connector (or connectors) did you use?**
Google Gemini, AssemblyAI, Supabase Database and AgentMail (4 Sprites connectors; no API keys live on the Sprite). The Keeper's voice lines were recorded once with ElevenLabs and ship as audio files, so visits cost no voice credits.

**Link to your code**
https://github.com/thatastral/wicket

**Link to your demo**
https://wicket-b63id.sprites.app (try a door at https://wicket-b63id.sprites.app/w/demo)

**Link to your post on X, Bluesky, LinkedIn, or Reddit (the one where you tagged @flydotio)**
_(your post link)_

**Is there anything else you'd like the judges to know?**
Busy people get knocked on all day: DMs, cold emails, "quick calls". Wicket gives them a door with an AI agent behind it, the Keeper. Visitors plead their case out loud, he asks one pointed question, then rules. Only what matters reaches you, by email and a pinned Telegram ping, and every visitor gets his reasons, including what would make a stronger case.

He's a fussy old doorman with a rubber stamp who demands proof and "promises a reading, never a reply". Under the costume the plumbing is real: he lives on one Fly.io Sprite and hears visitors (AssemblyAI), asks and rules (Gemini), keeps his ledger (Supabase) and writes to both sides from his own inbox (AgentMail), all through Sprites connectors, so no API keys live on the Sprite. Every case runs through a durable Postgres job queue with retries, owner and visitor replies share one email thread, and addresses stay private until both sides have spoken. It's live and anyone can try it.

The first, darker UI is kept on the `ui-v1-noir` branch (tag `v1-noir-ui`) to show the progression. Launch film: [video link]

## Draft social post (tag @flydotio)

> Busy people get knocked on all day. So I built them a smaller door, with a fussy old doorman behind it.
>
> Meet the Keeper, an AI agent who guards your door. Knock, plead your case out loud, and he asks you one question. Then he stamps it: the ones that matter reach you, everyone else gets his notes.
>
> It's a real tool you can use today. Built on a @flydotio Sprite for #Hacksgiving.
>
> Knock: https://wicket-b63id.sprites.app/w/demo

## For testers

- **Demo door** (no account needed, scripted Keeper): https://wicket-b63id.sprites.app/w/demo
- **Your own door:** https://wicket-b63id.sprites.app/office. Name your door, speak your rules, connect Telegram, then share `/w/<your-name>`.
- **Live case:** knock on your own door from another browser or phone, speak a short case, and answer the Keeper's question with a proof link. Within about a minute you get an email from "Wicket Keeper" (signed by the Keeper, Wicket's AI agent) and, if connected, a pinned Telegram message from him.
- **Report** anything that breaks: the page, what you did, and what you saw.

## X post (final draft, attach the film)

> Your inbox has no doorman. So I built one.
>
> Meet the Keeper: an AI agent who stands between you and the noise. To reach you, people knock and plead their case out loud. He asks one hard question, then rules.
>
> → Worth your time: it lands in your inbox + a pinned Telegram ping
> → Not today: they get his reasons and how to make a stronger case
> → Your email stays private until you both reply
>
> Built on a @flydotio Sprite for #Hacksgiving.
> Knock on a door: https://wicket-b63id.sprites.app/w/demo
>
> @Box @pinecone @ollama @apify [TypeSafe AI handle] [judges' personal handles]
