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
Wicket gives busy people a small door with a fussy old Keeper behind it. Visitors knock and plead their case out loud; the Keeper (an agent on a Fly.io Sprite) hears them, asks one pointed question, then stamps the worthy cases straight to your inbox and a pinned Telegram ping, and politely turns the rest away.

**Which Sprites connector (or connectors) did you use?**
Google Gemini, AssemblyAI, Supabase Database and AgentMail (4 Sprites connectors; no API keys live on the Sprite). The Keeper's voice lines were recorded once with ElevenLabs and ship as audio files, so visits cost no voice credits.

**Link to your code**
https://github.com/thatastral/wicket

**Link to your demo**
https://wicket-b63id.sprites.app (try a door at https://wicket-b63id.sprites.app/w/demo)

**Link to your post on X, Bluesky, LinkedIn, or Reddit (the one where you tagged @flydotio)**
_(your post link)_

**Is there anything else you'd like the judges to know?**
Built for the Weird Uncle Award. The Keeper is a theatrical old gatekeeper with his own recorded voice, office and rubber stamp, but the plumbing is real: visitors' voices are transcribed by AssemblyAI with a Gemini fallback, the Keeper asks one question and requires a proof link, every visitor gets an email with his reasons (and what to improve on a "not today"), every case goes through a durable Postgres job queue with retries so nothing is dropped, owner replies and visitor replies flow in one email thread through the Keeper's AgentMail inbox, and addresses stay private until both sides have spoken. Launch film: [video link]

## Draft social post (tag @flydotio)

> Busy people get knocked on all day. So I built them a smaller door.
>
> Wicket: visitors plead their case out loud to the Keeper, a fussy old agent living on a @flydotio Sprite. He asks one question, then decides who gets through, with an email and a pinned Telegram ping for the ones that matter.
>
> Built for #Hacksgiving with Sprites connectors for Gemini, AssemblyAI, Supabase and AgentMail.
>
> Knock: https://wicket-b63id.sprites.app/w/demo

## For testers

- **Demo door** (no account needed, scripted Keeper): https://wicket-b63id.sprites.app/w/demo
- **Your own door:** https://wicket-b63id.sprites.app/office. Name your door, speak your rules, connect Telegram, then share `/w/<your-name>`.
- **Live case:** knock on your own door from another browser or phone, speak a short case, and answer the Keeper's question with a proof link. Within about a minute you get the email from "Wicket Keeper" and, if connected, a pinned Telegram message.
- **Report** anything that breaks: the page, what you did, and what you saw.
