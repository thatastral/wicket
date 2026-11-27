import { db, type Submission } from "@/lib/server/db";
import { requireVisitor } from "@/lib/server/auth";
import { enqueue } from "@/lib/server/jobs";
import { errorResponse, HttpError } from "@/lib/server/security";
import { visitorSubmission } from "@/lib/server/views";

/**
 * Voice fallback. When transcription fails the case is kept (status needs_text) and the
 * visitor types what they said. JSON: { text }. Picks up where the voice step left off.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/submissions/[id]/fallback">) {
  try {
    const { id } = await ctx.params;
    const token = req.headers.get("x-visitor-token") ?? new URL(req.url).searchParams.get("t");
    const s = await requireVisitor(id, token);
    if (s.status !== "needs_text") throw new HttpError(409, "This case doesn't need a written version.");
    const { text = "" } = ((await req.json().catch(() => ({}))) ?? {}) as { text?: string };
    const body = text.trim().slice(0, 5000);
    if (body.length < 2) throw new HttpError(400, "Write down what you said, a sentence or two will do.");

    // If the challenge was already asked, this is the challenge answer; otherwise it's the case itself.
    const isChallenge = !!s.challenge_question;
    const [updated] = await db.update<Submission>(
      "submissions",
      { id: s.id, status: "needs_text" },
      isChallenge
        ? { challenge_answer: body, status: "deliberating", input_mode: "text", last_error: null }
        : { transcript: body, status: "evaluating", input_mode: "text", last_error: null },
    );
    if (!updated) throw new HttpError(409, "That's already with the Keeper.");
    await db.insert("messages", { submission_id: s.id, author: "visitor", channel: "text", body });
    await enqueue(isChallenge ? "rule" : "evaluate", { submissionId: s.id });
    return Response.json({ submission: visitorSubmission(updated) });
  } catch (err) {
    return errorResponse(err);
  }
}
