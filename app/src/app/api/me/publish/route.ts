import { db, type Recipient } from "@/lib/server/db";
import { requireOwner } from "@/lib/server/auth";
import { appUrl, errorResponse, HttpError } from "@/lib/server/security";
import { ownerRecipient } from "@/lib/server/views";

/** Open (or close) the door to the public. Requires approved rules. */
export async function POST(req: Request) {
  try {
    const r = await requireOwner();
    const { published = true } = ((await req.json().catch(() => ({}))) ?? {}) as { published?: boolean };
    if (published && !r.criteria_approved) throw new HttpError(409, "Approve your door rules before opening the door.");
    const [updated] = await db.update<Recipient>("recipients", { id: r.id }, { published });
    return Response.json({ recipient: ownerRecipient(updated), url: `${appUrl()}/w/${updated.slug}` });
  } catch (err) {
    return errorResponse(err);
  }
}
