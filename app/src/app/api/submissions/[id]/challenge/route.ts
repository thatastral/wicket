import { db, type Submission } from "@/lib/server/db";
import { requireVisitor } from "@/lib/server/auth";
import { enqueue } from "@/lib/server/jobs";
import { errorResponse, HttpError, saveAudio } from "@/lib/server/security";
import { visitorSubmission } from "@/lib/server/views";

/** Answer the Keeper's one challenge. multipart: audio=<file> or text=<string>, plus proof=<url> (required). */
export async function POST(req: Request, ctx: RouteContext<"/api/submissions/[id]/challenge">) {
  try {
    const { id } = await ctx.params;
    const token = req.headers.get("x-visitor-token") ?? new URL(req.url).searchParams.get("t");
    const s = await requireVisitor(id, token);
    if (s.status !== "challenge") throw new HttpError(409, "The Keeper isn't waiting on an answer for this case.");

    const form = await req.formData();
    const audio = form.get("audio");
    const text = typeof form.get("text") === "string" ? String(form.get("text")).trim().slice(0, 3000) : "";
    const proof = typeof form.get("proof") === "string" ? String(form.get("proof")).trim().slice(0, 500) : "";
    let proofUrl: string;
    try {
      const u = new URL(proof);
      if (!/^https?:$/.test(u.protocol)) throw new Error();
      proofUrl = u.toString();
    } catch {
      throw new HttpError(400, "Add a link that backs up your case: a website, a post, a deck, anything the Keeper can point to.");
    }
    let updated: Submission[];
    if (audio instanceof File && audio.size > 0) {
      const p = await saveAudio(audio, `challenge-${s.id}`);
      // Conditional update guards against double-submits.
      updated = await db.update<Submission>("submissions", { id: s.id, status: "challenge" }, { challenge_audio_path: p, proof_url: proofUrl, status: "transcribing" });
      if (updated.length) await enqueue("transcribe", { submissionId: s.id, stage: "challenge" });
    } else if (text.length >= 2) {
      updated = await db.update<Submission>("submissions", { id: s.id, status: "challenge" }, { challenge_answer: text, proof_url: proofUrl, status: "deliberating" });
      if (updated.length) {
        await db.insert("messages", { submission_id: s.id, author: "visitor", channel: "text", body: text });
        await enqueue("rule", { submissionId: s.id });
      }
    } else {
      throw new HttpError(400, "Give the Keeper an answer, spoken or written.");
    }
    if (!updated.length) throw new HttpError(409, "That answer is already with the Keeper.");
    return Response.json({ submission: visitorSubmission(updated[0]) });
  } catch (err) {
    return errorResponse(err);
  }
}
