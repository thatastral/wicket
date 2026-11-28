import { createHmac, timingSafeEqual } from "node:crypto";
import { db, type Message, type Submission } from "@/lib/server/db";
import { enqueue } from "@/lib/server/jobs";
import { agentmailWebhookSecret, type InboundMessage } from "@/lib/server/channels";

/** Verify AgentMail's Svix-style signature (secret from env or saved when the webhook was created). */
function verify(req: Request, raw: string, secret: string | null) {
  if (!secret) return process.env.NODE_ENV !== "production";
  const id = req.headers.get("svix-id") ?? req.headers.get("webhook-id");
  const ts = req.headers.get("svix-timestamp") ?? req.headers.get("webhook-timestamp");
  const sigs = req.headers.get("svix-signature") ?? req.headers.get("webhook-signature");
  if (!id || !ts || !sigs) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 5 * 60) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${ts}.${raw}`).digest();
  return sigs.split(" ").some((part) => {
    const [, sig] = part.split(",");
    if (!sig) return false;
    const got = Buffer.from(sig, "base64");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

const addr = (from?: string) => (from?.match(/<([^>]+)>/)?.[1] ?? from ?? "").trim().toLowerCase();

/** Visitor replies by email land here and are routed back to the same submission thread. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verify(req, raw, await agentmailWebhookSecret())) return Response.json({ error: "bad signature" }, { status: 401 });
  const event = JSON.parse(raw || "{}") as { event_type?: string; type?: string; message?: InboundMessage };
  const type = event.event_type ?? event.type;
  const m = event.message;
  if (type !== "message.received" || !m?.thread_id) return Response.json({ ok: true, ignored: true });

  const s = (await db.one<Submission>("submissions", { email_thread_id: m.thread_id }));
  if (!s) return Response.json({ ok: true, ignored: "unknown thread" });
  if (addr(m.from) !== s.visitor_email.toLowerCase()) return Response.json({ ok: true, ignored: "not the visitor" });

  const body = (m.extracted_text || m.text || "").trim().slice(0, 10000);
  if (!body) return Response.json({ ok: true, ignored: "empty" });

  // external_id is unique, so webhook retries can't duplicate a message.
  const saved = await db.insertIgnore<Message>(
    "messages",
    { submission_id: s.id, author: "visitor", channel: "email", body, external_id: m.message_id },
    "external_id",
  );
  if (saved) {
    await db.update("submissions", { id: s.id }, { last_email_message_id: m.message_id, recipient_status: "new" });
    await enqueue("relay_visitor_reply", { submissionId: s.id, messageId: saved.id });
  }
  return Response.json({ ok: true });
}
