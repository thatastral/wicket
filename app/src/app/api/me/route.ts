import { z } from "zod";
import { db, type Recipient } from "@/lib/server/db";
import { requireOwner } from "@/lib/server/auth";
import { errorResponse, HttpError } from "@/lib/server/security";
import { ownerRecipient } from "@/lib/server/views";

export async function GET() {
  try {
    return Response.json({ recipient: ownerRecipient(await requireOwner()) });
  } catch (err) {
    return errorResponse(err);
  }
}

const Patch = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  title: z.string().trim().max(120).nullable().optional(),
  email: z.email().max(200).optional(),
  pushoverUserKey: z.string().trim().regex(/^[A-Za-z0-9]{30}$/, "Pushover user keys are 30 letters and numbers.").nullable().optional(),
});

export async function PATCH(req: Request) {
  try {
    const r = await requireOwner();
    const parsed = Patch.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Check the form and try again.");
    const p = parsed.data;
    const patch: Record<string, unknown> = {};
    if (p.displayName !== undefined) patch.display_name = p.displayName;
    if (p.title !== undefined) patch.title = p.title || null;
    if (p.email !== undefined) patch.email = p.email;
    if (p.pushoverUserKey !== undefined) patch.pushover_user_key = p.pushoverUserKey || null;
    const [updated] = await db.update<Recipient>("recipients", { id: r.id }, patch);
    return Response.json({ recipient: ownerRecipient(updated) });
  } catch (err) {
    return errorResponse(err);
  }
}
