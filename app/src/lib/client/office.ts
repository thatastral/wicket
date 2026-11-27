"use client";

/** Owner-side API. `sample` mode serves fixtures so the office can be seen without a backend. */
export type Criteria = {
  wants: string[];
  avoids: string[];
  mustInclude: string[];
  challengeStyle: string;
  bar: "lenient" | "balanced" | "strict";
  notes?: string;
};

export type Owner = {
  id: string;
  slug: string;
  displayName: string;
  title: string | null;
  email: string;
  criteria: Criteria | null;
  criteriaTranscript: string | null;
  criteriaApproved: boolean;
  telegramConnected: boolean;
  pushoverUserKeySet: boolean;
  published: boolean;
};

export type Channels = {
  email: { address: string; ready: boolean };
  telegram: { available: boolean; connected: boolean; link: string | null };
  pushover: { available: boolean; connected: boolean; userKeySet: boolean };
};

export type CaseListItem = {
  id: string;
  visitorName: string;
  status: string;
  recipientStatus: "new" | "replied" | "declined" | "deferred";
  summary: string | null;
  urgency: "low" | "normal" | "high" | null;
  score: number | null;
  createdAt: string;
};

export type CaseFile = {
  id: string;
  visitor: { name: string; email: string };
  status: string;
  recipientStatus: CaseListItem["recipientStatus"];
  inputMode: "voice" | "text";
  transcript: string | null;
  challenge: { question: string; answer: string | null } | null;
  extracted: { who?: string; ask?: string; whyThisPerson?: string; offered?: string[]; linksMentioned?: string[] } | null;
  verdict: { decision: string; score: number; reasons: string[]; missing: string[] } | null;
  summary: string | null;
  urgency: CaseListItem["urgency"];
  keeperLine: string | null;
  lastError: string | null;
  createdAt: string;
  thread: { id: string; author: "visitor" | "recipient" | "keeper"; channel: string; body: string; at: string }[];
  notifications: { channel: string; status: string; attempts: number; last_error: string | null; sent_at: string | null }[];
};

export class OfficeError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(path, {
    ...rest,
    headers: json !== undefined ? { "content-type": "application/json", ...rest.headers } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new OfficeError(body.error ?? "Something jammed in the works. Try again.", res.status);
  return body as T;
}

export const office = {
  me: () => call<{ recipient: Owner }>("/api/me").then((r) => r.recipient),
  create: (input: { displayName: string; slug: string; email: string; title?: string }) =>
    call<{ recipient: Owner; officeLink: string }>("/api/recipients", { method: "POST", json: input }),
  update: (patch: Partial<{ displayName: string; title: string | null; email: string; pushoverUserKey: string | null }>) =>
    call<{ recipient: Owner }>("/api/me", { method: "PATCH", json: patch }).then((r) => r.recipient),
  draftFromVoice: (audio: Blob) => {
    const f = new FormData();
    f.set("audio", new File([audio], "rules.webm", { type: audio.type || "audio/webm" }));
    return call<{ transcript: string; criteria: Criteria }>("/api/me/criteria/draft", { method: "POST", body: f });
  },
  draftFromText: (text: string) => call<{ transcript: string; criteria: Criteria }>("/api/me/criteria/draft", { method: "POST", json: { text } }),
  saveCriteria: (criteria: Criteria, approved: boolean) =>
    call<{ recipient: Owner }>("/api/me/criteria", { method: "PUT", json: { criteria, approved } }).then((r) => r.recipient),
  channels: () => call<Channels>("/api/me/channels"),
  publish: (published = true) => call<{ recipient: Owner; url: string }>("/api/me/publish", { method: "POST", json: { published } }),
  cases: (view: string) => call<{ submissions: CaseListItem[]; counts: Record<string, number> }>(`/api/me/submissions?view=${view}`),
  caseFile: (id: string, token?: string | null) =>
    call<{ submission: CaseFile }>(`/api/review/${id}`, { headers: token ? { "x-review-token": token } : {} }).then((r) => r.submission),
  act: (id: string, token: string | null | undefined, action: "respond" | "decline" | "defer", body?: string) =>
    call<{ submission: CaseFile }>(`/api/review/${id}`, {
      method: "POST",
      headers: token ? { "x-review-token": token } : {},
      json: { action, body },
    }).then((r) => r.submission),
};

// ---------------------------------------------------------------------------------------
// Sample office (no backend needed)

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const SAMPLE_CASES: CaseFile[] = [
  {
    id: "sample-1",
    visitor: { name: "Ada Mensah", email: "ada@example.test" },
    status: "surfaced",
    recipientStatus: "new",
    inputMode: "voice",
    transcript:
      "Hi, I'm Ada, I run a two-person studio making voice tools for archivists. We've built a prototype that halves review time for oral-history backlogs. I'd like twenty minutes to show it to you before our pilot closes next Friday, because your team published the backlog numbers that made us start.",
    challenge: {
      question: "Suppose you get your twenty minutes. What, precisely, will be different for them at the end of it?",
      answer: "They'd leave with a working review queue for their backlog and a signed pilot slot, no cost.",
    },
    extracted: {
      who: "Ada Mensah, co-founder of a two-person archival tools studio",
      ask: "20 minutes to demo a review-backlog prototype before Friday",
      whyThisPerson: "Their team published the backlog numbers that inspired the product",
      offered: ["Free pilot slot", "Working review queue"],
      linksMentioned: [],
    },
    verdict: {
      decision: "qualify",
      score: 86,
      reasons: ["Specific, time-bound ask", "Clear reason for choosing you", "Offers something concrete"],
      missing: [],
    },
    summary:
      "Ada Mensah, co-founder of a small archival-tools studio, wants 20 minutes to demo a prototype that halves oral-history review time. Pilot closes next Friday. She cites your team's published backlog numbers.",
    urgency: "high",
    keeperLine: "Stamped and filed.",
    lastError: null,
    createdAt: hoursAgo(1.2),
    thread: [],
    notifications: [
      { channel: "email", status: "sent", attempts: 1, last_error: null, sent_at: hoursAgo(1.1) },
      { channel: "telegram", status: "sent", attempts: 1, last_error: null, sent_at: hoursAgo(1.1) },
      { channel: "pushover", status: "sent", attempts: 1, last_error: null, sent_at: hoursAgo(1.1) },
    ],
  },
  {
    id: "sample-2",
    visitor: { name: "Tomás Ruiz", email: "tomas@example.test" },
    status: "surfaced",
    recipientStatus: "replied",
    inputMode: "text",
    transcript: "I'm writing a piece on small teams that keep inboxes at zero and would love a 2-line quote from you by Thursday.",
    challenge: null,
    extracted: { who: "Tomás Ruiz, freelance journalist", ask: "A two-line quote by Thursday", whyThisPerson: "Known for inbox discipline", offered: [], linksMentioned: [] },
    verdict: { decision: "qualify", score: 72, reasons: ["Small, clear ask", "Has a deadline"], missing: [] },
    summary: "Tomás Ruiz, a freelance journalist, wants a two-line quote on inbox discipline for a piece due Thursday.",
    urgency: "normal",
    keeperLine: null,
    lastError: null,
    createdAt: hoursAgo(20),
    thread: [
      { id: "m1", author: "recipient", channel: "review", body: "Happy to. \"The door is small on purpose.\" Use it.", at: hoursAgo(18) },
      { id: "m2", author: "visitor", channel: "email", body: "Perfect, thank you! I'll send the link when it runs.", at: hoursAgo(16) },
    ],
    notifications: [{ channel: "email", status: "sent", attempts: 1, last_error: null, sent_at: hoursAgo(19.9) }],
  },
  {
    id: "sample-3",
    visitor: { name: "Growth Partners LLC", email: "outreach@example.test" },
    status: "declined",
    recipientStatus: "new",
    inputMode: "voice",
    transcript: "Hey! We help companies like yours 10x their pipeline. Do you have 15 minutes this week?",
    challenge: { question: "Which company exactly, and what do you know about it?", answer: "Your company, we work with lots of great teams." },
    extracted: { who: "Agency outreach", ask: "15-minute sales call", whyThisPerson: "not stated", offered: [], linksMentioned: [] },
    verdict: { decision: "decline", score: 12, reasons: ["Mass outreach", "Couldn't say why you"], missing: ["why this person"] },
    summary: "Generic sales outreach from an agency offering pipeline growth. Couldn't say why you specifically.",
    urgency: "low",
    keeperLine: null,
    lastError: null,
    createdAt: hoursAgo(30),
    thread: [],
    notifications: [],
  },
];

export const SAMPLE_OWNER: Owner = {
  id: "sample",
  slug: "demo",
  displayName: "R. Halloway",
  title: "Founder, Halloway & Co.",
  email: "you@example.test",
  criteria: {
    wants: ["Specific asks from people building in archives or media", "Press with a clear deadline", "Introductions from people I know"],
    avoids: ["Agency sales pitches", "Crypto", "Requests to 'pick my brain'"],
    mustInclude: ["What you need", "Why now"],
    challengeStyle: "Ask one blunt question that tests whether they know who I am.",
    bar: "balanced",
  },
  criteriaTranscript: null,
  criteriaApproved: true,
  telegramConnected: true,
  pushoverUserKeySet: true,
  published: true,
};
