import "server-only";
import { ConnectorError, connectorJson, connectorMode, isConfigured } from "./connectors";
import { db } from "./db";
import { appUrl } from "./security";

// Email (AgentMail connector) ---------------------------------------------------
// One Wicket inbox sends every email. Visitor replies land in the same inbox and come
// back through the AgentMail webhook, matched to the submission by thread id.

/** The Keeper's own address. AgentMail inbox ids are the address itself. */
export const KEEPER_INBOX = "wicketkeeper@agentmail.to";
const inbox = () => process.env.AGENTMAIL_INBOX_ID || KEEPER_INBOX;

export function emailReady() {
  return isConfigured("agentmail") && !!inbox();
}

type SentMessage = { message_id: string; thread_id: string };

/** Flags the owner's mail as important: Outlook shows a red "!", Apple Mail "!!", others sort it up. */
const PRIORITY = { "X-Priority": "1", "X-MSMail-Priority": "High", Importance: "high", Priority: "urgent" };

export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  labels?: string[];
  priority?: boolean;
}) {
  const path = `/v0/inboxes/${encodeURIComponent(inbox())}/messages/send`;
  const json = { to: [input.to], subject: input.subject, text: input.text, html: input.html, labels: input.labels };
  if (!input.priority) return connectorJson<SentMessage>("agentmail", path, { method: "POST", json });
  try {
    return await connectorJson<SentMessage>("agentmail", path, { method: "POST", json: { ...json, headers: PRIORITY } });
  } catch (err) {
    // If custom headers are ever refused, the email still goes out.
    if (err instanceof ConnectorError && err.status >= 400 && err.status < 500) {
      return connectorJson<SentMessage>("agentmail", path, { method: "POST", json });
    }
    throw err;
  }
}

export async function replyEmail(input: { messageId: string; text: string; html?: string; to?: string }) {
  return connectorJson<SentMessage>(
    "agentmail",
    `/v0/inboxes/${encodeURIComponent(inbox())}/messages/${encodeURIComponent(input.messageId)}/reply`,
    { method: "POST", json: { text: input.text, html: input.html, ...(input.to ? { to: [input.to] } : {}) } },
  );
}

export type InboundMessage = {
  message_id: string;
  thread_id: string;
  inbox_id?: string;
  from?: string;
  subject?: string;
  text?: string;
  extracted_text?: string;
  html?: string;
};

export async function listThreadMessages(threadId: string) {
  return connectorJson<{ messages: InboundMessage[] }>(
    "agentmail",
    `/v0/inboxes/${encodeURIComponent(inbox())}/threads/${encodeURIComponent(threadId)}`,
  );
}

/**
 * Make sure the Keeper's inbox exists and its replies webhook points at this server.
 * Runs once at startup so a fresh deploy needs no clicking around in AgentMail.
 */
export async function ensureMailbox() {
  if (!isConfigured("agentmail")) return;
  const id = inbox();
  try {
    await connectorJson("agentmail", `/v0/inboxes/${encodeURIComponent(id)}`);
  } catch (err) {
    if (!(err instanceof ConnectorError && err.status === 404)) throw err;
    const [username, domain] = id.split("@");
    await connectorJson("agentmail", "/v0/inboxes", {
      method: "POST",
      json: { username, ...(domain && domain !== "agentmail.to" ? { domain } : {}), display_name: "Wicket Keeper" },
    });
    console.log(`[wicket] opened the Keeper's inbox ${id}`);
  }

  const url = `${appUrl()}/api/webhooks/agentmail`;
  if (!url.startsWith("https://")) return; // AgentMail can't reach localhost
  // Through the Sprites connector webhooks aren't available; the worker polls the inbox instead.
  if (connectorMode("agentmail") === "gateway") return;
  type Hook = { webhook_id: string; url: string; secret?: string; inbox_ids?: string[] | null };
  const { webhooks = [] } = await connectorJson<{ webhooks?: Hook[] }>("agentmail", "/v0/webhooks");
  let hook = webhooks.find((h) => h.url === url);
  if (!hook) {
    hook = await connectorJson<Hook>("agentmail", "/v0/webhooks", {
      method: "POST",
      json: { url, event_types: ["message.received"], inbox_ids: [id] },
    });
    console.log(`[wicket] AgentMail will send replies to ${url}`);
  }
  if (hook.secret) {
    await db.insertIgnore("kv", { key: "agentmail_webhook_secret", value: { secret: hook.secret } }, "key");
    await db.update("kv", { key: "agentmail_webhook_secret" }, { value: { secret: hook.secret } });
    cachedSecret = hook.secret;
  }
}

let cachedSecret: string | null = null;
/** The signing secret for inbound AgentMail webhooks: env first, else the one saved at startup. */
export async function agentmailWebhookSecret() {
  if (process.env.AGENTMAIL_WEBHOOK_SECRET) return process.env.AGENTMAIL_WEBHOOK_SECRET;
  if (cachedSecret) return cachedSecret;
  const row = await db.one<{ value: { secret: string } }>("kv", { key: "agentmail_webhook_secret" }).catch(() => null);
  cachedSecret = row?.value?.secret ?? null;
  return cachedSecret;
}

// Telegram (Bot API, direct: Telegram is not a Sprites connector) -------------------

const tgToken = () => process.env.TELEGRAM_BOT_TOKEN ?? "";
export const telegramReady = () => !!tgToken();

export async function telegram<T = unknown>(method: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${tgToken()}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(method === "getUpdates" ? 35_000 : 15_000),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T; description?: string };
  if (!data.ok) {
    const err = new Error(`telegram ${method}: ${data.description ?? res.status}`) as Error & { retryable?: boolean };
    err.retryable = res.status === 429 || res.status >= 500;
    throw err;
  }
  return data.result as T;
}

let botUsername: string | null = null;
export async function telegramBotUsername() {
  if (process.env.TELEGRAM_BOT_USERNAME) return process.env.TELEGRAM_BOT_USERNAME;
  if (!botUsername && telegramReady()) {
    const me = await telegram<{ username: string }>("getMe", {});
    botUsername = me.username;
  }
  return botUsername;
}
