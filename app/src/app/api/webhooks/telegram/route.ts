import { handleTelegramUpdate } from "@/lib/server/worker";

/** Optional: Telegram webhook mode (TELEGRAM_MODE=webhook). Default is long polling from the worker. */
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  await handleTelegramUpdate(await req.json()).catch((e) => console.error("[wicket] telegram webhook", e));
  return Response.json({ ok: true });
}
