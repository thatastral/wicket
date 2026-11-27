import { requireVisitor } from "@/lib/server/auth";
import { errorResponse } from "@/lib/server/security";
import { visitorSubmission } from "@/lib/server/views";

/** Visitor polls their case: GET /api/submissions/:id  (header x-visitor-token or ?t=) */
export async function GET(req: Request, ctx: RouteContext<"/api/submissions/[id]">) {
  try {
    const { id } = await ctx.params;
    const token = req.headers.get("x-visitor-token") ?? new URL(req.url).searchParams.get("t");
    const s = await requireVisitor(id, token);
    return Response.json({ submission: visitorSubmission(s) }, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}
