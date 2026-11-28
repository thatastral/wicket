import "server-only";
import { db, type Job, type Recipient } from "./db";
import { runJob } from "./pipeline";
import { isConfigured } from "./connectors";
import { emailReady, ensureMailbox, telegram, telegramReady } from "./channels";
import { pollInbox } from "./inbound";

/**
 * The Keeper's heartbeat. Runs inside the Next.js server process on the Sprite:
 * claims durable jobs from Postgres, and long-polls Telegram for bot connections.
 */
export function startWorker() {
  if (globalThis.__wicketWorker) return;
  if (!isConfigured("supabase")) {
    console.warn("[wicket] worker not started: Supabase is not configured");
    return;
  }
  globalThis.__wicketWorker = true;
  console.log("[wicket] the Keeper is at his desk");
  void ensureMailbox().catch((err) => console.error("[wicket] couldn't set up the AgentMail inbox", err));
  void jobLoop();
  if (emailReady()) void mailLoop();
  if (telegramReady() && process.env.TELEGRAM_MODE !== "webhook") void telegramLoop();
}

async function jobLoop() {
  let wake: (() => void) | null = null;
  globalThis.__wicketWake = () => wake?.();
  for (;;) {
    let claimed: Job[] = [];
    try {
      claimed = await db.rpc<Job[]>("claim_jobs", { batch: 5 });
      await Promise.all(claimed.map(runJob));
    } catch (err) {
      console.error("[wicket] job loop error", err);
    }
    if (claimed.length) continue;
    await new Promise<void>((resolve) => {
      const t = setTimeout(resolve, 2000);
      wake = () => {
        clearTimeout(t);
        resolve();
      };
    });
    wake = null;
  }
}

/** Visitor email replies: checked every 20 seconds. */
async function mailLoop() {
  for (;;) {
    try {
      const n = await pollInbox();
      if (n) console.log(`[wicket] ${n} visitor email repl${n === 1 ? "y" : "ies"} filed`);
    } catch (err) {
      console.warn("[wicket] inbox check failed", err instanceof Error ? err.message : err);
    }
    await new Promise((r) => setTimeout(r, 20_000));
  }
}

type Update = { update_id: number; message?: { chat: { id: number }; text?: string; from?: { first_name?: string } } };

export async function handleTelegramUpdate(u: Update) {
  const m = u.message;
  if (!m?.text) return;
  const chatId = String(m.chat.id);
  const [cmd, code] = m.text.trim().split(/\s+/);
  if (cmd === "/start" && code) {
    const r = await db.one<Recipient>("recipients", { telegram_link_code: code });
    if (!r) {
      await telegram("sendMessage", { chat_id: chatId, text: "That key doesn't fit any door I know. Open the link from your Wicket office again." });
      return;
    }
    await db.update("recipients", { id: r.id }, { telegram_chat_id: chatId });
    await telegram("sendMessage", {
      chat_id: chatId,
      text: `Splendid. This chat is now on file for ${r.display_name}'s wicket. When a case gets stamped, I'll send word here and pin it until you've answered.\n\nSo you never miss one: long-press this chat in your chat list and choose Pin, and keep notifications on for it.`,
    });
    return;
  }
  await telegram("sendMessage", {
    chat_id: chatId,
    text: "I only deliver stamped cases here. To connect, use the Telegram link in your Wicket office.",
  });
}

async function telegramLoop() {
  const saved = await db.one<{ value: { offset: number } }>("kv", { key: "telegram_offset" }).catch(() => null);
  let offset = saved?.value.offset ?? 0;
  for (;;) {
    try {
      const updates = await telegram<Update[]>("getUpdates", { offset, timeout: 25, allowed_updates: ["message"] });
      for (const u of updates) {
        offset = u.update_id + 1;
        await handleTelegramUpdate(u).catch((e) => console.error("[wicket] telegram update failed", e));
      }
      if (updates.length) {
        await db.insertIgnore("kv", { key: "telegram_offset", value: { offset } }, "key");
        await db.update("kv", { key: "telegram_offset" }, { value: { offset } });
      }
    } catch (err) {
      console.error("[wicket] telegram poll error", err instanceof Error ? err.message : err);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}
