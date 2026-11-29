"use client";

/**
 * Visitor-side API. The door named "demo" runs the whole flow in the browser with a
 * scripted Keeper, so the experience can be shown without the backend.
 */
export type VisitorStatus =
  | "received"
  | "listening"
  | "reading"
  | "challenge"
  | "deliberating"
  | "surfaced"
  | "declined"
  | "needs_text"
  | "held";

export type VisitorCase = {
  id: string;
  status: VisitorStatus;
  transcript: string | null;
  challengeQuestion: string | null;
  challengeAnswer: string | null;
  keeperLine: string | null;
  /** The Keeper's notes for the visitor once ruled: why, and how to make a stronger case. */
  feedback?: string | null;
  improve?: string[];
  final: boolean;
};

export type Session = { id: string; token: string };

export class GateError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new GateError(body.error ?? "Something jammed in the works. Try again.", res.status);
  return body as T;
}

export interface Gate {
  submit(input: { name: string; email: string; audio?: Blob; text?: string; heard?: string }): Promise<{ session: Session; case: VisitorCase }>;
  poll(s: Session): Promise<VisitorCase>;
  answer(s: Session, input: { audio?: Blob; text?: string; heard?: string; proof: string }): Promise<VisitorCase>;
  writeInstead(s: Session, text: string): Promise<VisitorCase>;
}

function fileFor(blob: Blob) {
  const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
  return new File([blob], `voice.${ext}`, { type: blob.type || "audio/webm" });
}

export function liveGate(slug: string): Gate {
  return {
    async submit({ name, email, audio, text }) {
      const form = new FormData();
      form.set("name", name);
      form.set("email", email);
      if (audio) form.set("audio", fileFor(audio));
      if (text) form.set("text", text);
      const r = await json<{ submission: VisitorCase; visitorToken: string }>(
        await fetch(`/api/gate/${slug}/submissions`, { method: "POST", body: form }),
      );
      return { session: { id: r.submission.id, token: r.visitorToken }, case: r.submission };
    },
    async poll(s) {
      const r = await json<{ submission: VisitorCase }>(
        await fetch(`/api/submissions/${s.id}`, { headers: { "x-visitor-token": s.token }, cache: "no-store" }),
      );
      return r.submission;
    },
    async answer(s, { audio, text, proof }) {
      const form = new FormData();
      form.set("proof", proof);
      if (audio) form.set("audio", fileFor(audio));
      if (text) form.set("text", text);
      const r = await json<{ submission: VisitorCase }>(
        await fetch(`/api/submissions/${s.id}/challenge`, { method: "POST", headers: { "x-visitor-token": s.token }, body: form }),
      );
      return r.submission;
    },
    async writeInstead(s, text) {
      const r = await json<{ submission: VisitorCase }>(
        await fetch(`/api/submissions/${s.id}/fallback`, {
          method: "POST",
          headers: { "x-visitor-token": s.token, "content-type": "application/json" },
          body: JSON.stringify({ text }),
        }),
      );
      return r.submission;
    },
  };
}

// ---------------------------------------------------------------------------------------
// Demo door: a scripted Keeper with believable timings.

export function demoGate(recipientName: string): Gate {
  let state: VisitorCase & { at: number; next?: VisitorCase["status"] } = {
    id: "demo",
    status: "received",
    transcript: null,
    challengeQuestion: null,
    challengeAnswer: null,
    keeperLine: null,
    final: false,
    at: 0,
  };
  const now = () => performance.now();
  const set = (patch: Partial<typeof state>) => (state = { ...state, ...patch, at: now() });

  return {
    async submit({ text, heard, audio }) {
      const said = (text || heard || "").trim() || "I'd like five minutes of your time about something I'm building.";
      set({ status: audio ? "listening" : "reading", transcript: said });
      return { session: { id: "demo", token: "demo" }, case: { ...state } };
    },
    async poll() {
      const age = now() - state.at;
      if (state.status === "listening" && age > 1100) set({ status: "reading" });
      else if (state.status === "reading" && age > 2200) {
        const words = (state.transcript ?? "").split(/\s+/).length;
        set({
          status: "challenge",
          challengeQuestion:
            words < 25
              ? `That is rather brief. What exactly do you want from ${recipientName}, and why should it be them rather than anyone else?`
              : `Suppose ${recipientName} gives you ten minutes. What, precisely, will be different for them at the end of it?`,
          keeperLine: "One question, and then I shall decide.",
        });
      } else if (state.status === "deliberating" && age > 2000) {
        const good = (state.challengeAnswer ?? "").split(/\s+/).length >= 6;
        set({
          status: good ? "surfaced" : "declined",
          final: true,
          feedback: good
            ? `You said exactly what you wanted from ${recipientName} and backed it with a link. That is what this door is kept for.`
            : "The answer stayed general: it didn't say what you want, or why it should be this person.",
          improve: good
            ? ["Keep the first message to three lines.", "Lead with the one number that matters."]
            : ["Name the one thing you want, in one sentence.", "Say why this person, not anyone else.", "Link something real that backs it up."],
          keeperLine: good
            ? `Stamped and filed. Your case goes on ${recipientName}'s pile tonight. I promise a reading, not a reply.`
            : "I'm afraid that answer wouldn't satisfy the house. Be specific about what you need, and knock again another day.",
        });
      }
      return { ...state };
    },
    async answer(_s, { text, heard }) {
      set({ status: "deliberating", challengeAnswer: (text || heard || "").trim() || "(an answer, mumbled)" });
      return { ...state };
    },
    async writeInstead(_s, text) {
      set({ status: "reading", transcript: text });
      return { ...state };
    },
  };
}
