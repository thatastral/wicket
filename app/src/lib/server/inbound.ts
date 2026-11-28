import "server-only";
import { db, type Message, type Submission } from "./db";
import { enqueue } from "./jobs";
import { connectorJson } from "./connectors";
import { KEEPER_INBOX, type InboundMessage } from "./channels";

const addr = (from?: string) => (from?.match(/<([^>]+)>/)?.[1] ?? from ?? "").trim().toLowerCase();
const inbox = () => process.env.AGENTMAIL_INBOX_ID || KEEPER_INBOX;

/**
 * A visitor answered by email. Match it to its case by thread, keep it once, and pass it on
 * to the owner. Used by both the webhook and the inbox poll, so either path is enough.
 */
export async function receiveVisitorEmail(m: InboundMessage & { labels?: string[] }) {
  if (!m.thread_id || !m.message_id) return "ignored";
  const s = await db.one<Submission>("submissions", { email_thread_id: m.thread_id });
  if (!s) return "unknown thread";
  if (addr(m.from) !== s.visitor_email.toLowerCase()) return "not the visitor";
  const body = (m.extracted_text || m.text || "").trim().slice(0, 10000);
  if (!body) return "empty";
  // external_id is unique, so a webhook retry or a second poll can't duplicate a message.
  const saved = await db.insertIgnore<Message>(
    "messages",
    { submission_id: s.id, author: "visitor", channel: "email", body, external_id: m.message_id },
    "external_id",
  );
  if (!saved) return "duplicate";
  await db.update("submissions", { id: s.id }, { last_email_message_id: m.message_id, recipient_status: "new" });
  await enqueue("relay_visitor_reply", { submissionId: s.id, messageId: saved.id });
  return "saved";
}

/** A PostgREST in.() list: each value quoted, escaped and URL-encoded, so no id can break the query. */
const inList = (values: string[]) =>
  values.map((v) => encodeURIComponent(`"${v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`)).join(",");

type Listed = { message_id: string; thread_id: string; labels?: string[]; from?: string };

/**
 * The Sprites AgentMail connector doesn't forward webhooks, so the Keeper checks his own
 * post: newest received messages on threads that belong to a case.
 */
export async function pollInbox() {
  const { messages = [] } = await connectorJson<{ messages?: Listed[] }>(
    "agentmail",
    `/v0/inboxes/${encodeURIComponent(inbox())}/messages?limit=100&labels=received`,
  );
  const received = messages.filter((m) => m.labels?.includes("received") && m.thread_id);
  if (!received.length) return 0;
  const threads = [...new Set(received.map((m) => m.thread_id))];
  const cases = await db.raw<{ email_thread_id: string }[]>(
    `submissions?select=email_thread_id&email_thread_id=in.(${inList(threads)})`,
  );
  const known = new Set(cases.map((c) => c.email_thread_id));
  const ids = received.filter((m) => known.has(m.thread_id)).map((m) => m.message_id);
  if (!ids.length) return 0;
  const seen = await db.raw<{ external_id: string }[]>(
    `messages?select=external_id&external_id=in.(${inList(ids)})`,
  );
  const done = new Set(seen.map((r) => r.external_id));
  // The connector doesn't serve single messages, but a thread comes back with every body.
  const fresh = received.filter((m) => ids.includes(m.message_id) && !done.has(m.message_id));
  let saved = 0;
  for (const threadId of new Set(fresh.map((m) => m.thread_id))) {
    const { messages: full = [] } = await connectorJson<{ messages?: InboundMessage[] }>(
      "agentmail",
      `/v0/inboxes/${encodeURIComponent(inbox())}/threads/${encodeURIComponent(threadId)}`,
    );
    for (const m of full) {
      if (!fresh.some((f) => f.message_id === m.message_id)) continue;
      if ((await receiveVisitorEmail({ ...m, thread_id: m.thread_id ?? threadId })) === "saved") saved++;
    }
  }
  return saved;
}
