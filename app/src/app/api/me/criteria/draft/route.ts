import { unlink } from "node:fs/promises";
import { db } from "@/lib/server/db";
import { requireOwner } from "@/lib/server/auth";
import { draftCriteria } from "@/lib/server/keeper";
import { transcribeFile, TranscriptionError } from "@/lib/server/transcribe";
import { errorResponse, HttpError, saveAudio } from "@/lib/server/security";

export const maxDuration = 120;

/**
 * The owner speaks (or types) what they want to hear; the Keeper drafts door rules.
 * multipart: audio=<file>  |  json: { text }
 */
export async function POST(req: Request) {
  try {
    const r = await requireOwner();
    let transcript = "";
    const type = req.headers.get("content-type") ?? "";
    if (type.includes("multipart/form-data")) {
      const form = await req.formData();
      const audio = form.get("audio");
      const text = form.get("text");
      if (audio instanceof File && audio.size > 0) {
        const p = await saveAudio(audio, `criteria-${r.id}`);
        try {
          transcript = await transcribeFile(p, { timeoutMs: 90_000 });
        } catch (e) {
          if (e instanceof TranscriptionError) throw new HttpError(422, "The Keeper couldn't make that out. Try again, or type it instead.");
          throw e;
        } finally {
          await unlink(p).catch(() => {});
        }
      } else if (typeof text === "string") transcript = text;
    } else {
      const body = (await req.json().catch(() => ({}))) as { text?: string };
      transcript = body.text ?? "";
    }
    transcript = transcript.trim().slice(0, 6000);
    if (transcript.length < 10) throw new HttpError(400, "Tell the Keeper a little more about what you want to hear.");

    const criteria = await draftCriteria({ name: r.display_name, transcript });
    await db.update("recipients", { id: r.id }, { criteria_transcript: transcript, criteria, criteria_approved: false });
    return Response.json({ transcript, criteria });
  } catch (err) {
    return errorResponse(err);
  }
}
