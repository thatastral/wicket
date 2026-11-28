import { z } from "zod";
import { db, type Recipient } from "@/lib/server/db";
import { setOwnerCookie } from "@/lib/server/auth";
import { appUrl, errorResponse, hashToken, HttpError, newToken } from "@/lib/server/security";
import { officeKeyEmail } from "@/lib/server/templates";
import { emailReady, sendEmail } from "@/lib/server/channels";
import { ownerRecipient } from "@/lib/server/views";

/** Paths the app itself uses for its own doors and pages. */
const RESERVED = new Set(["demo", "office", "review", "api", "preview", "admin", "wicket"]);

const Body = z.object({
  displayName: z.string().trim().min(1).max(80),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/, "Use 3–40 lowercase letters, numbers or dashes."),
  email: z.email().max(200),
  title: z.string().trim().max(120).optional(),
});

/** Create a recipient office. Returns the office key once, and sets it as a cookie. */
export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Check the form and try again.");
    const { displayName, slug, email, title } = parsed.data;
    if (RESERVED.has(slug) || (await db.one("recipients", { slug }))) throw new HttpError(409, "That door name is taken. Try another.");

    const token = newToken();
    const r = await db.insert<Recipient>("recipients", {
      display_name: displayName,
      slug,
      email,
      title: title || null,
      owner_token_hash: hashToken(token),
      telegram_link_code: newToken(12),
    });
    await setOwnerCookie(r.id, token);

    const officeLink = `${appUrl()}/api/session?r=${r.id}&k=${token}`;
    if (emailReady()) {
      // Best effort: the cookie already works on this device.
      await sendEmail({ to: email, ...officeKeyEmail(displayName, officeLink), labels: ["wicket", "office-key"] }).catch((e) => console.warn("[wicket] office key email failed", e));
    }
    return Response.json({ recipient: ownerRecipient(r), officeLink }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
