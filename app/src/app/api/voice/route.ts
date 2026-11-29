import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { errorResponse, HttpError } from "@/lib/server/security";
import { KEEPER_LINES } from "@/lib/keeper-lines";

const Body = z.object({ line: z.string().max(40) });

/**
 * The Keeper only ever speaks lines he has already recorded (public/assets/voice).
 * Nothing here calls a speech API, so there is no cost, no lag and no stand-in voice.
 */
export async function POST(req: Request) {
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success || !Object.hasOwn(KEEPER_LINES, parsed.data.line)) throw new HttpError(404, "Nothing to say.");
    const file = path.join(process.cwd(), "public", "assets", "voice", `${parsed.data.line}.mp3`);
    const audio = await readFile(file).catch(() => null);
    if (!audio) throw new HttpError(404, "Nothing to say.");
    return new Response(new Uint8Array(audio), { headers: { "content-type": "audio/mpeg", "cache-control": "public, max-age=86400" } });
  } catch (err) {
    return errorResponse(err);
  }
}
