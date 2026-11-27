import { requireOwner } from "@/lib/server/auth";
import { emailReady, pushoverReady, telegramBotUsername, telegramReady } from "@/lib/server/channels";
import { errorResponse } from "@/lib/server/security";

/** Where the Keeper will send word, and how to connect what's missing. */
export async function GET() {
  try {
    const r = await requireOwner();
    const bot = telegramReady() ? await telegramBotUsername().catch(() => null) : null;
    return Response.json({
      email: { address: r.email, ready: emailReady() },
      telegram: {
        available: telegramReady(),
        connected: !!r.telegram_chat_id,
        link: bot && r.telegram_link_code ? `https://t.me/${bot}?start=${r.telegram_link_code}` : null,
      },
      pushover: {
        available: pushoverReady(r.pushover_user_key) || pushoverReady("x"),
        connected: pushoverReady(r.pushover_user_key),
        userKeySet: !!r.pushover_user_key,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
