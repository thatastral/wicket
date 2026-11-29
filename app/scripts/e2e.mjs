#!/usr/bin/env node
// End-to-end run against a live Wicket: owner sets up a door, a visitor pleads by voice,
// answers the Keeper's question by voice, and the owner replies from the case file.
//
//   BASE=https://wicket-b63id.sprites.app OWNER_EMAIL=you@x.com VISITOR_EMAIL=them@y.com node scripts/e2e.mjs
//
// Voice clips are made with macOS `say` + ffmpeg (WebM/Opus, like Chrome's recorder).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = (process.env.BASE ?? "http://localhost:3100").replace(/\/$/, "");
const OWNER_EMAIL = process.env.OWNER_EMAIL;
const VISITOR_EMAIL = process.env.VISITOR_EMAIL;
const PLEA = process.env.PLEA ?? "fit";
if (!OWNER_EMAIL || !VISITOR_EMAIL) throw new Error("Set OWNER_EMAIL and VISITOR_EMAIL");

const dir = mkdtempSync(join(tmpdir(), "wicket-e2e-"));
let cookie = "";
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1).padStart(5)}s]`, ...a);

async function call(path, init = {}, tries = 4) {
  const headers = new Headers(init.headers);
  if (cookie) headers.set("cookie", cookie);
  const res = await fetch(BASE + path, { ...init, headers, redirect: "manual" });
  // The Sprite proxy occasionally answers 401/302 for a moment after a deploy: try again.
  if ((res.status === 401 || res.status === 302) && tries > 1 && !(init.body instanceof FormData)) {
    await new Promise((r) => setTimeout(r, 1500));
    return call(path, init, tries - 1);
  }
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path} → ${res.status} ${JSON.stringify(body)}`);
  return body;
}
const json = (method, body) => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

function voice(name, text) {
  const aiff = join(dir, `${name}.aiff`);
  const webm = join(dir, `${name}.webm`);
  execFileSync("say", ["-v", "Daniel", "-o", aiff, text]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", aiff, "-c:a", "libopus", "-b:a", "48k", webm]);
  return new Blob([readFileSync(webm)], { type: "audio/webm;codecs=opus" });
}

async function poll(id, token, until) {
  for (let i = 0; i < 120; i++) {
    const { submission } = await call(`/api/submissions/${id}`, { headers: { "x-visitor-token": token } });
    if (until(submission)) return submission;
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error("timed out waiting for the Keeper");
}

const health = await call("/api/health");
log("health", JSON.stringify(health));

// 1. The owner opens an office and sets the door's rules (or reuse a door with SLUG=…).
const REUSE = process.env.SLUG;
const slug = REUSE ?? `e2e-${Date.now().toString(36)}`;
if (!REUSE) {
  const { recipient } = await call("/api/recipients", json("POST", { displayName: "Ada Test", slug, email: OWNER_EMAIL, title: "Founder, Test Co." }));
  log("office opened:", recipient.slug);
  const { criteria } = await call(
    "/api/me/criteria/draft",
    json("POST", {
      text: "I want to hear from founders building developer tools or AI agents, and from people offering paid speaking slots. Turn away crypto token promotions, SEO agencies and anything that asks me to click a link before explaining itself. Everyone must say who they are and what they want from me.",
    }),
  );
  log("rules drafted:", JSON.stringify(criteria));
  await call("/api/me/criteria", json("PUT", { criteria, approved: true }));
  await call("/api/me/publish", json("POST", { published: true }));
  log("door published:", `${BASE}/w/${slug}`);

}
// 2. A visitor knocks and pleads by voice.
const plea =
  PLEA === "vague"
    ? "Hi, I'm Sam. I've got an idea I think Ada would really like. Could we chat sometime?"
    : PLEA === "fit"
    ? "Hello, my name is Sam Okafor. I'm the founder of Lanternfish, a small team building an open source debugger for AI agents. We'd like fifteen minutes of your time to get feedback on our tracing design before we launch next month."
    : "Hi there, I run an SEO agency and we can get your site to the top of Google in thirty days, guaranteed. Just click the link in my email to claim the discount.";
const form = new FormData();
form.set("name", "Sam Okafor");
form.set("email", VISITOR_EMAIL);
form.set("audio", voice("plea", plea), "plea.webm");
const created = await call(`/api/gate/${slug}/submissions`, { method: "POST", body: form });
const id = created.submission.id;
const token = created.visitorToken;
log("case filed:", id);

let s = await poll(id, token, (x) => x.status === "challenge" || x.final || x.status === "needs_text");
log("transcript:", s.transcript);
log("status:", s.status, "| keeper:", s.keeperLine);

// 3. The Keeper's one question, answered by voice.
if (s.status === "challenge") {
  log("question:", s.challengeQuestion);
  const answer = new FormData();
  answer.set(
    "audio",
    voice("answer", "The tracing design is mostly done, but we're unsure whether to record every tool call or only failures. You've shipped agent tooling at scale, so your view would save us weeks. Fifteen minutes on a call, any day next week."),
    "answer.webm",
  );
  answer.set("proof", process.env.PROOF ?? "https://github.com/thatastral/wicket");
  await call(`/api/submissions/${id}/challenge`, { method: "POST", body: answer, headers: { "x-visitor-token": token } });
  s = await poll(id, token, (x) => x.final || x.status === "needs_text");
}
log("verdict:", s.status, "| keeper:", s.keeperLine);

// 4. The owner opens the case file and the notifications that went out.
if (REUSE) {
  log("reused door: owner steps skipped (no office cookie). Check Telegram and the owner's inbox.");
  process.exit(0);
}
await new Promise((r) => setTimeout(r, 8000));
const review = await call(`/api/review/${id}`);
const c = review.submission;
log("summary:", c.summary, "| urgency:", c.urgency);
log("verdict detail:", JSON.stringify(c.verdict));
log("notifications:", JSON.stringify(c.notifications));

if (c.status === "surfaced") {
  await call(`/api/review/${id}`, json("POST", { action: "respond", body: "Thanks Sam. Happy to talk next Tuesday at 3pm UK time. Send a calendar invite." }));
  log("owner replied from the case file");
  await new Promise((r) => setTimeout(r, 8000));
  const after = await call(`/api/review/${id}`);
  log("thread:", JSON.stringify(after.submission.thread.map((m) => `${m.author}/${m.channel}: ${m.body.slice(0, 60)}`)));
  log("notifications:", JSON.stringify(after.submission.notifications));
}
log(`office: ${BASE}/office  (cookie session: ${cookie ? "yes" : "no"})`);
