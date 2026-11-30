import "server-only";
import { db, type Job, type Message, type Recipient, type Submission } from "./db";
import { backoffMs, enqueue, isRetryable, PermanentError } from "./jobs";
import { firstReading, finalRuling } from "./keeper";
import { TranscriptionError, transcribeFile } from "./transcribe";
import {
  emailReady,
  replyEmail,
  sendEmail,
  telegram,
  telegramReady,
} from "./channels";
import { notificationEmail, relayEmail, replyEmailBody, visitorConfirmationEmail, visitorDeclinedEmail } from "./templates";
import { contactShared } from "./views";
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

/** A job that arrives after its case has moved on (a retry, a sweep) does nothing. */
const stale = (s: Submission, allowed: Submission["status"][]) => {
  if (allowed.includes(s.status)) return false;
  console.warn(`[wicket] skipping stale step for ${s.id}: case is ${s.status}`);
  return true;
};

/** Review links carry a one-time-issued token; we store only its hash, so we keep the raw link in kv. */
async function reviewLink(submissionId: string) {
  const row = await db.one<{ value: { url: string } }>("kv", { key: `review:${submissionId}` });
  return row?.value.url ?? `${appUrl()}/office`;
}

// Handlers ---------------------------------------------------------------------

async function transcribe(job: Job) {
  const { submissionId, stage } = job.payload as { submissionId: string; stage: "case" | "challenge" };
  const { s, r } = await load(submissionId);
  if (stale(s, stage === "case" ? ["received", "transcribing"] : ["challenge", "deliberating", "transcribing"])) return;
  if (stage === "challenge" && s.challenge_answer) return;
  const audio = stage === "case" ? s.audio_path : s.challenge_audio_path;
  if (!audio) throw new PermanentError("no audio on file");
  await setSub(s.id, { status: "transcribing" });
  const text = await transcribeFile(audio, { names: [r.display_name, r.slug, s.visitor_name] });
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
  if (stale(s, ["received", "transcribing", "evaluating"])) return;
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
  if (stale(s, ["evaluating", "challenge", "deliberating", "transcribing"])) return;
  await setSub(s.id, { status: "deliberating" });
  const ruling = await finalRuling(r, s);
  const surfaced = ruling.verdict.decision === "qualify";
  await setSub(s.id, {
    status: surfaced ? "surfaced" : "declined",
    verdict: {
      ...ruling.verdict,
      headline: ruling.headline?.replace(/["“”]/g, "").slice(0, 90),
      feedback: ruling.feedback?.slice(0, 800),
      improve: (ruling.improve ?? []).slice(0, 3).map((x) => x.slice(0, 140)),
    },
    summary: ruling.summary,
    keeper_line: ruling.keeperLine,
    urgency: ruling.urgency,
  });
  await db.insert("messages", { submission_id: s.id, author: "keeper", channel: "text", body: ruling.keeperLine });
  if (surfaced) await escalate(s.id, r);
  else if (emailReady()) {
    // Not today: the visitor still hears back, with why and what would make a stronger case.
    const n = await db.insertIgnore<{ id: string }>("notifications", { submission_id: s.id, channel: "visitor_email" }, "submission_id,channel");
    if (n) await enqueue("notify", { submissionId: s.id, notificationId: n.id, channel: "visitor_email" });
  }
}

/** Queue one notification per available channel. Each one retries on its own. */
export async function escalate(submissionId: string, r: Recipient, opts: { visitor?: boolean } = {}) {
  const channels: string[] = [];
  if (emailReady()) channels.push("email", ...(opts.visitor === false ? [] : ["visitor_email"]));
  if (telegramReady() && r.telegram_chat_id) channels.push("telegram");
  for (const channel of channels) {
    // One row per (case, channel): a second escalation of the same case sends nothing new.
    const n = await db.insertIgnore<{ id: string }>("notifications", { submission_id: submissionId, channel }, "submission_id,channel");
    if (n) await enqueue("notify", { submissionId, notificationId: n.id, channel });
  }
}

async function notify(job: Job) {
  const { submissionId, notificationId, channel } = job.payload as {
    submissionId: string;
    notificationId: string;
    channel: "email" | "visitor_email" | "telegram";
  };
  // A retry must never send the same word twice.
  const n = await db.one<{ status: string }>("notifications", { id: notificationId });
  if (n?.status === "sent") return;
  const { s, r } = await load(submissionId);
  const link = await reviewLink(s.id);
  try {
    if (channel === "email") {
      const mail = notificationEmail(r, s, link);
      await sendEmail({ to: r.email, ...mail, labels: ["wicket", "notification"], priority: s.urgency !== "low" });
    } else if (channel === "visitor_email") {
      const mail = s.status === "declined" ? visitorDeclinedEmail(r, s) : visitorConfirmationEmail(r, s);
      const sent = await sendEmail({ to: s.visitor_email, ...mail, labels: ["wicket", "visitor"] });
      await setSub(s.id, { email_thread_id: sent.thread_id, last_email_message_id: sent.message_id });
    } else if (channel === "telegram") {
      if (!r.telegram_chat_id) throw new PermanentError("telegram not connected");
      const flag = s.urgency === "high" ? "🔔 Time-sensitive\n" : "";
      const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
      const body = `${flag}<b>${esc(s.verdict?.headline ?? `${s.visitor_name} passed the Keeper`)}</b>\n\n${esc((s.summary ?? "").slice(0, 700))}\n\n<i>From ${esc(s.visitor_name)}. Stamped by the Keeper, Wicket's AI agent.</i>`;
      const reply_markup = link.startsWith("https://") ? { inline_keyboard: [[{ text: "Open the case", url: link }]] } : undefined;
      // The case arrives as a card so it stands out in the chat list; plain text if the photo can't be sent.
      const sent = await telegram<{ message_id: number }>("sendPhoto", {
        chat_id: r.telegram_chat_id,
        photo: `${appUrl()}/brand/telegram-case.jpg`,
        caption: body,
        parse_mode: "HTML",
        reply_markup,
      }).catch((e) => {
        console.warn("[wicket] telegram photo failed, sending text", e instanceof Error ? e.message : e);
        return telegram<{ message_id: number }>("sendMessage", {
          chat_id: r.telegram_chat_id,
          parse_mode: "HTML",
          text: body,
          link_preview_options: { is_disabled: true },
          reply_markup,
        });
      });
      // Pin it so it sits at the top of the chat until the owner answers. Best effort.
      await telegram("pinChatMessage", { chat_id: r.telegram_chat_id, message_id: sent.message_id, disable_notification: true })
        .then(() => db.insertIgnore("kv", { key: `tgpin:${s.id}`, value: { chat: r.telegram_chat_id, message: sent.message_id } }, "key"))
        .catch((e) => console.warn("[wicket] telegram pin failed", e instanceof Error ? e.message : e));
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
  const thread = await db.select<Message>("messages", { submission_id: s.id });
  const shared = contactShared(thread);
  // Each channel is marked once delivered, so a retry (say email failed) never re-sends Telegram.
  const done = async (ch: string) => !!(await db.one("kv", { key: `relay:${msg.id}:${ch}` }).catch(() => null));
  const mark = (ch: string) => db.insertIgnore("kv", { key: `relay:${msg.id}:${ch}`, value: { at: new Date().toISOString() } }, "key");
  if (telegramReady() && r.telegram_chat_id && !(await done("tg"))) {
    await telegram("sendMessage", {
      chat_id: r.telegram_chat_id,
      text: `${s.visitor_name} replied:\n\n${msg.body.slice(0, 1500)}`,
      reply_markup: link.startsWith("https://") ? { inline_keyboard: [[{ text: "Open the case", url: link }]] } : undefined,
    });
    await mark("tg");
  }
  if (emailReady() && !(await done("email"))) {
    const mail = relayEmail(r, s, msg.body, link, shared);
    await sendEmail({ to: r.email, ...mail, labels: ["wicket", "relay"], priority: true });
    await mark("email");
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
  } else if (job.kind === "email_visitor" || job.kind === "relay_visitor_reply") {
    // A reply that couldn't be delivered stays visible on the case instead of vanishing.
    const who = job.kind === "email_visitor" ? "the visitor" : "you";
    await setSub(submissionId, { last_error: `A reply couldn't be delivered to ${who}: ${message}` });
    await db.insert("messages", {
      submission_id: submissionId,
      author: "keeper",
      channel: "text",
      body: `I couldn't deliver the last reply to ${who}. It's kept here; try sending it again.`,
    });
  }
}

export async function runJob(job: Job) {
  const handler = handlers[job.kind];
  if (!handler) {
    await db.update("jobs", { id: job.id }, { status: "dead", last_error: `unknown kind ${job.kind}` });
    return;
  }
  let ok = false;
  try {
    await handler(job);
    ok = true;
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
  // Marking done is separate from the work: if this write fails, the job is reclaimed later
  // and the handlers' own guards make the rerun a no-op, instead of running the work twice.
  if (ok) {
    for (let i = 0; i < 3; i++) {
      try {
        await db.update("jobs", { id: job.id }, { status: "done", last_error: null });
        return;
      } catch (e) {
        if (i === 2) console.error(`[wicket] couldn't mark job ${job.id} done`, e);
        await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
      }
    }
  }
}

/** Once the owner has dealt with a case, take its Telegram message off the pinned bar. */
export async function unpinCase(submissionId: string) {
  const row = await db.one<{ value: { chat: string; message: number } }>("kv", { key: `tgpin:${submissionId}` }).catch(() => null);
  if (!row || !telegramReady()) return;
  await telegram("unpinChatMessage", { chat_id: row.value.chat, message_id: row.value.message }).catch(() => {});
}
