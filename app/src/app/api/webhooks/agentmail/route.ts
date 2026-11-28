import { createHmac, timingSafeEqual } from "node:crypto";
import { receiveVisitorEmail } from "@/lib/server/inbound";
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

/** Visitor replies by email land here (when AgentMail can reach us directly). */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verify(req, raw, await agentmailWebhookSecret())) return Response.json({ error: "bad signature" }, { status: 401 });
  const event = JSON.parse(raw || "{}") as { event_type?: string; type?: string; message?: InboundMessage };
  const type = event.event_type ?? event.type;
  if (type !== "message.received" || !event.message) return Response.json({ ok: true, ignored: true });
  const result = await receiveVisitorEmail(event.message);
  return Response.json({ ok: true, result });
}
