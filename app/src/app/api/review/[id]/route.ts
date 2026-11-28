import { unpinCase } from "@/lib/server/pipeline";
import { z } from "zod";
import { db, type Message, type Submission } from "@/lib/server/db";
import { requireReviewer } from "@/lib/server/auth";
import { enqueue } from "@/lib/server/jobs";
import { errorResponse, HttpError } from "@/lib/server/security";
import { reviewSubmission } from "@/lib/server/views";

function token(req: Request) {
  return req.headers.get("x-review-token") ?? new URL(req.url).searchParams.get("t");
}

async function view(s: Submission) {
  const [messages, notifications] = await Promise.all([
    db.raw<Message[]>(`messages?select=*&submission_id=eq.${s.id}&order=created_at.asc`),
    db.raw<unknown[]>(`notifications?select=channel,status,attempts,last_error,sent_at&submission_id=eq.${s.id}&order=created_at.asc`),
  ]);
  return reviewSubmission(s, messages, notifications);
}

/** The protected case file. Accepts ?t=<review token> or the owner's office cookie. */
export async function GET(req: Request, ctx: RouteContext<"/api/review/[id]">) {
  try {
    const { id } = await ctx.params;
    const s = await requireReviewer(id, token(req));
    return Response.json({ submission: await view(s) }, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}

const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("respond"), body: z.string().trim().min(1, "Write a reply first.").max(5000) }),
  z.object({ action: z.literal("decline"), body: z.string().trim().max(5000).optional() }),
  z.object({ action: z.literal("defer") }),
]);

/** Respond (emails the visitor), decline (optionally with a note), or defer. */
export async function POST(req: Request, ctx: RouteContext<"/api/review/[id]">) {
  try {
    const { id } = await ctx.params;
    const s = await requireReviewer(id, token(req));
    const parsed = Action.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Pick an action.");
    const a = parsed.data;
    const status = a.action === "respond" ? "replied" : a.action === "decline" ? "declined" : "deferred";
    const body = "body" in a ? a.body : undefined;
    if (body) {
      const m = await db.insert<Message>("messages", { submission_id: s.id, author: "recipient", channel: "review", body });
      await enqueue("email_visitor", { submissionId: s.id, messageId: m.id });
    }
    const [updated] = await db.update<Submission>("submissions", { id: s.id }, { recipient_status: status });
    if (status !== "deferred") void unpinCase(s.id);
    return Response.json({ submission: await view(updated) });
  } catch (err) {
    return errorResponse(err);
  }
}
