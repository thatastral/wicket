import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { connector, isConfigured } from "@/lib/server/connectors";
import { requireVisitor } from "@/lib/server/auth";
import { errorResponse, HttpError } from "@/lib/server/security";
import { KEEPER_LINES, type KeeperLineKey } from "@/lib/keeper-lines";

const Body = z.union([
  z.object({ line: z.string() }),
  z.object({ submissionId: z.string(), token: z.string(), kind: z.enum(["challenge", "verdict", "greeting"]) }),
]);

const dir = () => path.join(process.env.DATA_DIR ?? path.join(process.cwd(), ".data"), "voice");

/**
 * The Keeper speaks. ElevenLabs (via the Sprites connector) renders each line once; it is
 * cached on the Sprite's disk after that. Only allowlisted lines or a submission's own
 * Keeper lines can be voiced.
 */
export async function POST(req: Request) {
  try {
    // Default: "Wicket Old Man", the voice designed for the Keeper.
    const voice = process.env.ELEVENLABS_VOICE_ID || "uxJ6DrOhKIiHQsbp347v";
    if (!voice || !isConfigured("elevenlabs")) throw new HttpError(503, "The Keeper has lost his voice tonight.");
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "Nothing to say.");

    let text: string | null = null;
    if ("line" in parsed.data) {
      text = KEEPER_LINES[parsed.data.line as KeeperLineKey] ?? null;
    } else {
      const s = await requireVisitor(parsed.data.submissionId, parsed.data.token);
      text = parsed.data.kind === "challenge" ? s.challenge_question : s.keeper_line;
    }
    if (!text) throw new HttpError(404, "Nothing to say.");

    const model = process.env.ELEVENLABS_MODEL || "eleven_v3";
    const key = createHash("sha256").update(`${voice}:${model}:${text}`).digest("hex").slice(0, 32);
    const file = path.join(dir(), `${key}.mp3`);
    let audio = await readFile(file).catch(() => null);
    if (!audio) {
      const res = await connector("elevenlabs", `/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "audio/mpeg" },
        body: JSON.stringify({ text, model_id: model, voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35 } }),
        timeoutMs: 30_000,
      });
      audio = Buffer.from(await res.arrayBuffer());
      await mkdir(dir(), { recursive: true });
      await writeFile(file, audio);
    }
    return new Response(new Uint8Array(audio), {
      headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=86400" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
