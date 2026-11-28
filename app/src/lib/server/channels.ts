import "server-only";
import { connectorJson, isConfigured } from "./connectors";

// Email (AgentMail connector) ---------------------------------------------------
// One Wicket inbox sends every email. Visitor replies land in the same inbox and come
// back through the AgentMail webhook, matched to the submission by thread id.

const inbox = () => process.env.AGENTMAIL_INBOX_ID ?? "";

export function emailReady() {
  return isConfigured("agentmail") && !!inbox();
}

type SentMessage = { message_id: string; thread_id: string };

export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  labels?: string[];
}) {
  return connectorJson<SentMessage>(
    "agentmail",
    `/v0/inboxes/${encodeURIComponent(inbox())}/messages/send`,
    { method: "POST", json: { to: [input.to], subject: input.subject, text: input.text, html: input.html, labels: input.labels } },
  );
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
