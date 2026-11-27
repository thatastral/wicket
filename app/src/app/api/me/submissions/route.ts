import { db, type Submission } from "@/lib/server/db";
import { requireOwner } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/security";
import { listItem } from "@/lib/server/views";

/**
 * The inbox tray. ?view=pile (surfaced + held, default) | ?view=turned-away (declined)
 * | ?view=in-progress | ?view=all. Nothing is hidden for good: every view is one click away.
 */
export async function GET(req: Request) {
  try {
    const r = await requireOwner();
    const view = new URL(req.url).searchParams.get("view") ?? "pile";
    const statusFilter: Record<string, string | null> = {
      pile: "in.(surfaced,failed)",
      "turned-away": "eq.declined",
      "in-progress": "in.(received,transcribing,evaluating,challenge,deliberating,needs_text)",
      all: null,
    };
    const status = statusFilter[view] ?? statusFilter.pile;
    const rows = await db.raw<Submission[]>(
      `submissions?select=*&recipient_id=eq.${r.id}${status ? `&status=${status}` : ""}&order=created_at.desc&limit=200`,
    );
    const counts = await db.raw<{ status: string }[]>(`submissions?select=status&recipient_id=eq.${r.id}&limit=1000`);
    const tally = counts.reduce<Record<string, number>>((acc, { status }) => {
      acc[status] = (acc[status] ?? 0) + 1;
      return acc;
    }, {});
    return Response.json({ view, submissions: rows.map(listItem), counts: tally });
  } catch (err) {
    return errorResponse(err);
  }
}
