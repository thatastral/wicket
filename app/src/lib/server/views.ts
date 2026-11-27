import "server-only";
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
  pushoverUserKeySet: !!r.pushover_user_key,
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
  keeperLine: s.keeper_line,
  final: ["surfaced", "declined", "failed"].includes(s.status),
});

export const reviewSubmission = (s: Submission, messages: Message[], notifications: unknown[]) => ({
  id: s.id,
  visitor: { name: s.visitor_name, email: s.visitor_email },
  status: s.status,
  recipientStatus: s.recipient_status,
  inputMode: s.input_mode,
  transcript: s.transcript,
  challenge: s.challenge_question ? { question: s.challenge_question, answer: s.challenge_answer } : null,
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
