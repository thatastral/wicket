import "server-only";
import { db, type Job, type Recipient, type Submission } from "./db";
import { enqueue } from "./jobs";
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
  void sweepLoop();
  if (emailReady()) void mailLoop();
  if (telegramReady() && process.env.TELEGRAM_MODE !== "webhook") void telegramLoop();
}

async function jobLoop() {
  let wake: (() => void) | null = null;
  globalThis.__wicketWake = () => wake?.();
  // Jobs run side by side (up to MAX at once), so one slow transcription never holds up
  // a notification behind it.
  const MAX = 6;
  let inflight = 0;
  for (;;) {
    let claimed: Job[] = [];
    try {
      const free = MAX - inflight;
      if (free > 0) claimed = await db.rpc<Job[]>("claim_jobs", { batch: free });
      for (const job of claimed) {
        inflight++;
        void runJob(job)
          .catch((err) => console.error(`[wicket] job ${job.id} crashed`, err))
          .finally(() => {
            inflight--;
            globalThis.__wicketWake?.();
          });
      }
    } catch (err) {
      console.error("[wicket] job loop error", err);
    }
    if (claimed.length && inflight < MAX) continue;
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

/**
 * Nothing is left half-done: once a minute, any case stuck mid-way with no job behind it
 * (say the server stopped between saving the case and queuing its next step) gets one.
 */
async function sweepLoop() {
  for (;;) {
    await new Promise((r) => setTimeout(r, 60_000));
    try {
      const cutoff = new Date(Date.now() - 4 * 60_000).toISOString();
      const stuck = await db.raw<Submission[]>(
        `submissions?select=*&status=in.(received,transcribing,evaluating,deliberating)&updated_at=lt.${encodeURIComponent(cutoff)}&limit=20`,
      );
      for (const s of stuck) {
        const live = await db.raw<{ id: number }[]>(
          `jobs?select=id&payload->>submissionId=eq.${encodeURIComponent(s.id)}&status=in.(queued,running)&limit=1`,
        );
        if (live.length) continue;
        const [kind, payload] =
          s.status === "received" || (s.status === "transcribing" && !s.transcript)
            ? (["transcribe", { submissionId: s.id, stage: "case" }] as const)
            : s.status === "deliberating" && s.challenge_audio_path && !s.challenge_answer
              ? (["transcribe", { submissionId: s.id, stage: "challenge" }] as const)
              : s.status === "deliberating" || (s.status === "transcribing" && s.challenge_audio_path)
                ? (["rule", { submissionId: s.id }] as const)
                : (["evaluate", { submissionId: s.id }] as const);
        if (s.input_mode === "text" && kind === "transcribe") continue;
        console.warn(`[wicket] sweeping ${s.id} (${s.status}) → ${kind}`);
        await enqueue(kind, payload);
      }
    } catch (err) {
      console.warn("[wicket] sweep failed", err instanceof Error ? err.message : err);
    }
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
      await telegram("sendMessage", { chat_id: chatId, text: "The Keeper here. That key doesn't fit any door I know. Open the link from your Wicket office again." });
      return;
    }
    await db.update("recipients", { id: r.id }, { telegram_chat_id: chatId });
    await telegram("sendMessage", {
      chat_id: chatId,
      text: `The Keeper here, Wicket's AI agent. Splendid: this chat is now on file for ${r.display_name}'s wicket. When a case gets stamped, I'll send word here and pin it until you've answered.\n\nSo you never miss one: long-press this chat in your chat list and choose Pin, and keep notifications on for it.`,
    });
    return;
  }
  await telegram("sendMessage", {
    chat_id: chatId,
    text: "The Keeper here, Wicket's AI agent. I only deliver stamped cases here. To connect, use the Telegram link in your Wicket office.",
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
