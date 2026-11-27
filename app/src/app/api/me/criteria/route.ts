import { z } from "zod";
import { db, type Recipient } from "@/lib/server/db";
import { requireOwner } from "@/lib/server/auth";
import { errorResponse, HttpError } from "@/lib/server/security";
import { ownerRecipient } from "@/lib/server/views";

const rule = z.string().trim().min(1).max(160);
const Criteria = z.object({
  wants: z.array(rule).max(20),
  avoids: z.array(rule).max(20),
  mustInclude: z.array(rule).max(10),
  challengeStyle: z.string().trim().max(300),
  bar: z.enum(["lenient", "balanced", "strict"]),
  notes: z.string().trim().max(500).optional(),
});

/** Save edited door rules. `approved: true` locks them in for the Keeper. */
export async function PUT(req: Request) {
  try {
    const r = await requireOwner();
    const body = (await req.json().catch(() => null)) as { criteria?: unknown; approved?: boolean } | null;
    const parsed = Criteria.safeParse(body?.criteria);
    if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Those rules don't look right.");
    if (body?.approved && parsed.data.wants.length === 0) throw new HttpError(400, "Add at least one thing you want to hear about.");
    const [updated] = await db.update<Recipient>("recipients", { id: r.id }, {
      criteria: parsed.data,
      criteria_approved: !!body?.approved,
    });
    return Response.json({ recipient: ownerRecipient(updated) });
  } catch (err) {
    return errorResponse(err);
  }
}
