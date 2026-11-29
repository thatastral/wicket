import "server-only";
import { maskEmail } from "./templates";
import type { Message, Recipient, Submission } from "./db";

/** What the public sees of a recipient. */
export const publicRecipient = (r: Recipient) => ({
  slug: r.slug,
  displayName: r.display_name,
  title: r.title,
  published: r.published,
  wants: r.criteria?.wants ?? [],
  mustInclude: r.criteria?.mustInclude ?? [],
});

/** What the owner sees of themselves. */
export const ownerRecipient = (r: Recipient) => ({
  id: r.id,
  slug: r.slug,
  displayName: r.display_name,
  title: r.title,
  email: r.email,
  criteria: r.criteria,
  criteriaTranscript: r.criteria_transcript,
  criteriaApproved: r.criteria_approved,
  telegramConnected: !!r.telegram_chat_id,
  published: r.published,
});

const visitorStatus: Record<Submission["status"], string> = {
  received: "received",
  transcribing: "listening",
  evaluating: "reading",
  challenge: "challenge",
  deliberating: "deliberating",
  surfaced: "surfaced",
  declined: "declined",
  needs_text: "needs_text",
  failed: "held",
};

/** What the visitor sees: never internal scores or reasons beyond the Keeper's own line. */
export const visitorSubmission = (s: Submission) => ({
  id: s.id,
  status: visitorStatus[s.status],
  transcript: s.transcript,
  challengeQuestion: s.status === "challenge" ? s.challenge_question : null,
  challengeAnswer: s.challenge_answer,
  feedback: s.verdict?.feedback ?? null,
  improve: s.verdict?.improve ?? [],
  keeperLine: s.keeper_line,
  final: ["surfaced", "declined", "failed"].includes(s.status),
});

/** Addresses stay private until both sides have spoken: the owner replied and the visitor answered by email. */
export const contactShared = (messages: Pick<Message, "author" | "channel">[]) =>
  messages.some((m) => m.author === "recipient") && messages.some((m) => m.author === "visitor" && m.channel === "email");

export const reviewSubmission = (s: Submission, messages: Message[], notifications: unknown[]) => ({
  id: s.id,
  visitor: {
    name: s.visitor_name,
    email: contactShared(messages) ? s.visitor_email : maskEmail(s.visitor_email),
    shared: contactShared(messages),
  },
  status: s.status,
  recipientStatus: s.recipient_status,
  inputMode: s.input_mode,
  transcript: s.transcript,
  challenge: s.challenge_question ? { question: s.challenge_question, answer: s.challenge_answer } : null,
  proofUrl: s.proof_url,
  extracted: s.extracted,
  verdict: s.verdict,
  summary: s.summary,
  urgency: s.urgency,
  keeperLine: s.keeper_line,
  lastError: s.last_error,
  createdAt: s.created_at,
  thread: messages.map((m) => ({ id: m.id, author: m.author, channel: m.channel, body: m.body, at: m.created_at })),
  notifications,
});

export const listItem = (s: Submission) => ({
  id: s.id,
  visitorName: s.visitor_name,
  status: s.status,
  recipientStatus: s.recipient_status,
  summary: s.summary,
  urgency: s.urgency,
  score: s.verdict?.score ?? null,
  createdAt: s.created_at,
});
