import "server-only";
import { db, type Job, type Message, type Recipient, type Submission } from "./db";
import { backoffMs, enqueue, isRetryable, PermanentError } from "./jobs";
import { firstReading, finalRuling } from "./keeper";
import { TranscriptionError, transcribeFile } from "./transcribe";
import {
  emailReady,
  pushover,
  pushoverReady,
  replyEmail,
  sendEmail,
  telegram,
  telegramReady,
} from "./channels";
import { notificationEmail, replyEmailBody, visitorConfirmationEmail } from "./templates";
import { appUrl } from "./security";

// Helpers ----------------------------------------------------------------------

async function load(submissionId: string) {
  const s = await db.one<Submission>("submissions", { id: submissionId });
  if (!s) throw new PermanentError(`submission ${submissionId} not found`);
  const r = await db.one<Recipient>("recipients", { id: s.recipient_id });
  if (!r) throw new PermanentError(`recipient ${s.recipient_id} not found`);
  return { s, r };
}

const setSub = (id: string, patch: Partial<Submission>) => db.update<Submission>("submissions", { id }, patch);

/** Review links carry a one-time-issued token; we store only its hash, so we keep the raw link in kv. */
async function reviewLink(submissionId: string) {
  const row = await db.one<{ value: { url: string } }>("kv", { key: `review:${submissionId}` });
  return row?.value.url ?? `${appUrl()}/office`;
}

// Handlers ---------------------------------------------------------------------

async function transcribe(job: Job) {
  const { submissionId, stage } = job.payload as { submissionId: string; stage: "case" | "challenge" };
  const { s } = await load(submissionId);
  const audio = stage === "case" ? s.audio_path : s.challenge_audio_path;
  if (!audio) throw new PermanentError("no audio on file");
  await setSub(s.id, { status: "transcribing" });
  const text = await transcribeFile(audio);
  if (stage === "case") {
    await setSub(s.id, { transcript: text, status: "evaluating" });
    await db.insert("messages", { submission_id: s.id, author: "visitor", channel: "voice", body: text });
    await enqueue("evaluate", { submissionId });
  } else {
    await setSub(s.id, { challenge_answer: text, status: "deliberating" });
    await db.insert("messages", { submission_id: s.id, author: "visitor", channel: "voice", body: text });
    await enqueue("rule", { submissionId });
  }
}

async function evaluate(job: Job) {
  const { submissionId } = job.payload as { submissionId: string };
  const { s, r } = await load(submissionId);
  if (!s.transcript) throw new PermanentError("nothing to evaluate");
  await setSub(s.id, { status: "evaluating" });
  const reading = await firstReading(r, s);
  const decision = reading.verdict.decision;

  if (decision === "challenge" && reading.challengeQuestion.trim()) {
    await setSub(s.id, {
      status: "challenge",
      extracted: reading.extracted,
      verdict: reading.verdict,
      challenge_question: reading.challengeQuestion.trim(),
      keeper_line: reading.keeperLine,
    });
    await db.insert("messages", { submission_id: s.id, author: "keeper", channel: "text", body: reading.challengeQuestion.trim() });
    return;
  }
  // Clear cases skip the challenge and go straight to a written ruling (for the summary + urgency).
  await setSub(s.id, { status: "deliberating", extracted: reading.extracted, verdict: reading.verdict });
  await enqueue("rule", { submissionId });
}

async function rule(job: Job) {
  const { submissionId } = job.payload as { submissionId: string };
  const { s, r } = await load(submissionId);
  await setSub(s.id, { status: "deliberating" });
  const ruling = await finalRuling(r, s);
  const surfaced = ruling.verdict.decision === "qualify";
  await setSub(s.id, {
    status: surfaced ? "surfaced" : "declined",
    verdict: ruling.verdict,
    summary: ruling.summary,
    keeper_line: ruling.keeperLine,
    urgency: ruling.urgency,
  });
  await db.insert("messages", { submission_id: s.id, author: "keeper", channel: "text", body: ruling.keeperLine });
  if (surfaced) await escalate(s.id, r);
}

/** Queue one notification per available channel. Each one retries on its own. */
export async function escalate(submissionId: string, r: Recipient, opts: { visitor?: boolean } = {}) {
  const channels: string[] = [];
  if (emailReady()) channels.push("email", ...(opts.visitor === false ? [] : ["visitor_email"]));
  if (telegramReady() && r.telegram_chat_id) channels.push("telegram");
  if (pushoverReady(r.pushover_user_key)) channels.push("pushover");
  for (const channel of channels) {
    const n = await db.insert<{ id: string }>("notifications", { submission_id: submissionId, channel });
    await enqueue("notify", { submissionId, notificationId: n.id, channel });
  }
}

async function notify(job: Job) {
  const { submissionId, notificationId, channel } = job.payload as {
    submissionId: string;
    notificationId: string;
    channel: "email" | "visitor_email" | "telegram" | "pushover";
  };
  const { s, r } = await load(submissionId);
  const link = await reviewLink(s.id);
  try {
    if (channel === "email") {
      const mail = notificationEmail(r, s, link);
      await sendEmail({ to: r.email, ...mail, labels: ["wicket", "notification"] });
    } else if (channel === "visitor_email") {
      const mail = visitorConfirmationEmail(r, s);
      const sent = await sendEmail({ to: s.visitor_email, ...mail, labels: ["wicket", "visitor"] });
      await setSub(s.id, { email_thread_id: sent.thread_id, last_email_message_id: sent.message_id });
    } else if (channel === "telegram") {
      if (!r.telegram_chat_id) throw new PermanentError("telegram not connected");
      const flag = s.urgency === "high" ? "🔔 " : "";
      await telegram("sendMessage", {
        chat_id: r.telegram_chat_id,
        text: `${flag}The Keeper stamped a case for you.\n\nFrom: ${s.visitor_name}\n\n${s.summary ?? ""}`,
        link_preview_options: { is_disabled: true },
        reply_markup: link.startsWith("https://")
          ? { inline_keyboard: [[{ text: "Open the case file", url: link }]] }
          : undefined,
      });
    } else if (channel === "pushover") {
      // The agent decides how loudly to buzz: urgency comes from the Keeper's ruling.
      await pushover({
        userKey: r.pushover_user_key,
        title: `Wicket: ${s.visitor_name}`,
        message: s.summary ?? "A case was surfaced for your review.",
        url: link,
        urlTitle: "Open the case file",
        priority: s.urgency === "high" ? 1 : s.urgency === "low" ? -1 : 0,
      });
    }
    await db.update("notifications", { id: notificationId }, { status: "sent", sent_at: new Date().toISOString(), attempts: job.attempts });
  } catch (err) {
    const final = !isRetryable(err) || job.attempts >= job.max_attempts;
    await db.update("notifications", { id: notificationId }, {
      status: final ? "failed" : "pending",
      attempts: job.attempts,
      last_error: String(err instanceof Error ? err.message : err).slice(0, 500),
    });
    throw err;
  }
}

async function emailVisitor(job: Job) {
  const { submissionId, messageId } = job.payload as { submissionId: string; messageId: string };
  const { s, r } = await load(submissionId);
  const msg = await db.one<Message>("messages", { id: messageId });
  if (!msg) throw new PermanentError("message not found");
  const body = replyEmailBody(r, s, msg.body);
  const sent = s.last_email_message_id
    ? await replyEmail({ messageId: s.last_email_message_id, to: s.visitor_email, ...body })
    : await sendEmail({ to: s.visitor_email, subject: body.subject, text: body.text, html: body.html, labels: ["wicket", "reply"] });
  await setSub(s.id, { email_thread_id: sent.thread_id, last_email_message_id: sent.message_id });
}

async function relayVisitorReply(job: Job) {
  const { submissionId, messageId } = job.payload as { submissionId: string; messageId: string };
  const { s, r } = await load(submissionId);
  const msg = await db.one<Message>("messages", { id: messageId });
  if (!msg) throw new PermanentError("message not found");
  const link = await reviewLink(s.id);
  const text = `${s.visitor_name} wrote back:\n\n${msg.body.slice(0, 1500)}`;
  if (telegramReady() && r.telegram_chat_id) {
    await telegram("sendMessage", {
      chat_id: r.telegram_chat_id,
      text,
      reply_markup: link.startsWith("https://") ? { inline_keyboard: [[{ text: "Open the case file", url: link }]] } : undefined,
    });
  }
  if (emailReady()) {
    await sendEmail({
      to: r.email,
      subject: `Re: ${s.visitor_name}'s case`,
      text: `${text}\n\nOpen the case file: ${link}`,
      labels: ["wicket", "relay"],
    });
  }
}

const handlers: Record<string, (job: Job) => Promise<void>> = {
  transcribe,
  evaluate,
  rule,
  notify,
  email_visitor: emailVisitor,
  relay_visitor_reply: relayVisitorReply,
};

// Failure handling: nothing is silently dropped ------------------------------------

async function onGiveUp(job: Job, err: unknown) {
  const submissionId = job.payload.submissionId as string | undefined;
  if (!submissionId) return;
  const message = String(err instanceof Error ? err.message : err).slice(0, 500);
  if (job.kind === "transcribe") {
    // Voice failed: keep the submission and ask the visitor to type instead.
    await setSub(submissionId, { status: "needs_text", last_error: message });
  } else if (job.kind === "evaluate" || job.kind === "rule") {
    // The Keeper couldn't rule. Keep it, flag it, and still tell the owner it exists.
    await setSub(submissionId, { status: "failed", last_error: message });
    const s = await db.one<Submission>("submissions", { id: submissionId });
    const r = s && (await db.one<Recipient>("recipients", { id: s.recipient_id }));
    if (s && r) {
      if (!s.summary) await setSub(s.id, { summary: `The Keeper couldn't rule on this one, so it's in your pile unjudged. ${s.visitor_name} said: "${(s.transcript ?? "").slice(0, 200)}"` });
      await escalate(s.id, r, { visitor: false });
    }
  }
}

export async function runJob(job: Job) {
  const handler = handlers[job.kind];
  if (!handler) {
    await db.update("jobs", { id: job.id }, { status: "dead", last_error: `unknown kind ${job.kind}` });
    return;
  }
  try {
    await handler(job);
    await db.update("jobs", { id: job.id }, { status: "done", last_error: null });
  } catch (err) {
    const message = String(err instanceof Error ? err.message : err).slice(0, 1000);
    const retry = !(err instanceof TranscriptionError && !err.retryable) && isRetryable(err) && job.attempts < job.max_attempts;
    console.warn(`[wicket] job ${job.id} ${job.kind} attempt ${job.attempts} failed: ${message}${retry ? " (will retry)" : ""}`);
    if (retry) {
      await db.update("jobs", { id: job.id }, {
        status: "queued",
        last_error: message,
        run_after: new Date(Date.now() + backoffMs(job.attempts)).toISOString(),
      });
    } else {
      await db.update("jobs", { id: job.id }, { status: "dead", last_error: message });
      await onGiveUp(job, err).catch((e) => console.error("[wicket] onGiveUp failed", e));
    }
  }
}
