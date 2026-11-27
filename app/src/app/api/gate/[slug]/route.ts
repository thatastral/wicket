import { db, type Recipient } from "@/lib/server/db";
import { errorResponse, HttpError } from "@/lib/server/security";
import { publicRecipient } from "@/lib/server/views";

/** The nameplate on a door. */
export async function GET(_req: Request, ctx: RouteContext<"/api/gate/[slug]">) {
  try {
    const { slug } = await ctx.params;
    const r = /^[a-z0-9-]{3,40}$/.test(slug) ? await db.one<Recipient>("recipients", { slug }) : null;
    if (!r || !r.published) throw new HttpError(404, "There's no door by that name. Check the link.");
    return Response.json({ recipient: publicRecipient(r) });
  } catch (err) {
    return errorResponse(err);
  }
}
