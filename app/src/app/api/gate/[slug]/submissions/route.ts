import { z } from "zod";
import { db, type Recipient, type Submission } from "@/lib/server/db";
import { enqueue } from "@/lib/server/jobs";
import { appUrl, errorResponse, hashToken, HttpError, ipHash, newToken, saveAudio } from "@/lib/server/security";
import { visitorSubmission } from "@/lib/server/views";

const Visitor = z.object({
  name: z.string().trim().min(1, "Tell the Keeper your name.").max(80),
  email: z.email("The Keeper needs a working email to send replies.").max(200),
  text: z.string().trim().max(5000).optional(),
});

const PER_HOUR = Number(process.env.RATE_LIMIT_PER_HOUR ?? 5);

/**
 * A visitor makes their case. multipart/form-data: name, email, and audio (voice) or text (fallback).
 * The submission and audio are persisted before any processing; the agent picks it up from the job queue.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/gate/[slug]/submissions">) {
  try {
    const { slug } = await ctx.params;
    const r = /^[a-z0-9-]{3,40}$/.test(slug) ? await db.one<Recipient>("recipients", { slug }) : null;
    if (!r || !r.published) throw new HttpError(404, "There's no door by that name.");

    const form = await req.formData().catch(() => {
      throw new HttpError(400, "The Keeper couldn't read that. Try again.");
    });
    const parsed = Visitor.safeParse({
      name: form.get("name"),
      email: form.get("email"),
      text: typeof form.get("text") === "string" ? form.get("text") : undefined,
    });
    if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Check your details.");
    const audio = form.get("audio");
    const hasAudio = audio instanceof File && audio.size > 0;
    const text = parsed.data.text ?? "";
    if (!hasAudio && text.length < 20) throw new HttpError(400, "Make your case in a sentence or two at least.");

    // Rate limit per visitor per door.
    const ip = ipHash(req);
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const recent = await db.count("submissions", `recipient_id=eq.${r.id}&ip_hash=eq.${ip}&created_at=gte.${since}`);
    if (recent >= PER_HOUR) throw new HttpError(429, "The Keeper has heard enough from you this hour. Come back later.");

    const visitorToken = newToken();
    const reviewToken = newToken();
    const audioPath = hasAudio ? await saveAudio(audio as File, `case-${r.id}`) : null;
    const s = await db.insert<Submission>("submissions", {
      recipient_id: r.id,
      visitor_name: parsed.data.name,
      visitor_email: parsed.data.email,
      input_mode: hasAudio ? "voice" : "text",
      audio_path: audioPath,
      transcript: hasAudio ? null : text,
      status: hasAudio ? "received" : "evaluating",
      visitor_token_hash: hashToken(visitorToken),
      review_token_hash: hashToken(reviewToken),
      ip_hash: ip,
    });
    await db.insert("kv", { key: `review:${s.id}`, value: { url: `${appUrl()}/review/${s.id}?t=${reviewToken}` } });
    if (hasAudio) {
      await enqueue("transcribe", { submissionId: s.id, stage: "case" });
    } else {
      await db.insert("messages", { submission_id: s.id, author: "visitor", channel: "text", body: text });
      await enqueue("evaluate", { submissionId: s.id });
    }
    return Response.json({ submission: visitorSubmission(s), visitorToken }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
