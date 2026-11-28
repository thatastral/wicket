import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { connector, isConfigured } from "@/lib/server/connectors";
import { speakWithGemini } from "@/lib/server/gemini";
import { requireVisitor } from "@/lib/server/auth";
import { errorResponse, HttpError } from "@/lib/server/security";
import { KEEPER_LINES, type KeeperLineKey } from "@/lib/keeper-lines";

const Body = z.union([
  z.object({ line: z.string() }),
  z.object({ submissionId: z.string(), token: z.string(), kind: z.enum(["challenge", "verdict", "greeting"]) }),
]);

const dir = () => path.join(process.env.DATA_DIR ?? path.join(process.cwd(), ".data"), "voice");

/** ElevenLabs with a direct key when one is set, else through the Sprites connector. */
async function elevenlabs(voice: string, model: string, text: string) {
  const path = `/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`;
  const init = {
    method: "POST",
    headers: { "content-type": "application/json", accept: "audio/mpeg" } as Record<string, string>,
    body: JSON.stringify({ text, model_id: model, voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35 } }),
  };
  if (process.env.ELEVENLABS_API_KEY) {
    const res = await fetch(`https://api.elevenlabs.io${path}`, {
      ...init,
      headers: { ...init.headers, "xi-api-key": process.env.ELEVENLABS_API_KEY },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`elevenlabs ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }
  const res = await connector("elevenlabs", path, { ...init, timeoutMs: 30_000 });
  return Buffer.from(await res.arrayBuffer());
}

/**
 * The Keeper speaks. ElevenLabs renders each line in his designed voice; if it can't
 * (the Sprites connector only forwards voice-agent endpoints), Gemini speaks it instead.
 * Each line is rendered once and cached on the Sprite's disk. Only allowlisted lines or a
 * submission's own Keeper lines can be voiced.
 */
export async function POST(req: Request) {
  try {
    // Default: "Wicket Old Man", the voice designed for the Keeper.
    const voice = process.env.ELEVENLABS_VOICE_ID || "uxJ6DrOhKIiHQsbp347v";
    if (!isConfigured("elevenlabs") && !isConfigured("gemini")) throw new HttpError(503, "The Keeper has lost his voice tonight.");
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "Nothing to say.");

    let text: string | null = null;
    if ("line" in parsed.data) {
      text = Object.hasOwn(KEEPER_LINES, parsed.data.line) ? KEEPER_LINES[parsed.data.line as KeeperLineKey] : null;
    } else {
      const s = await requireVisitor(parsed.data.submissionId, parsed.data.token);
      text = parsed.data.kind === "challenge" ? s.challenge_question : s.keeper_line;
    }
    if (!text) throw new HttpError(404, "Nothing to say.");

    const model = process.env.ELEVENLABS_MODEL || "eleven_v3";
    const key = createHash("sha256").update(`${voice}:${model}:${text}`).digest("hex").slice(0, 32);
    const mp3 = path.join(dir(), `${key}.mp3`);
    const wav = path.join(dir(), `${key}.wav`);
    let audio = await readFile(mp3).catch(() => null);
    let type = "audio/mpeg";
    if (!audio) {
      audio = await readFile(wav).catch(() => null);
      type = "audio/wav";
    }
    if (!audio) {
      await mkdir(dir(), { recursive: true });
      try {
        if (!isConfigured("elevenlabs") && !process.env.ELEVENLABS_API_KEY) throw new Error("no elevenlabs");
        audio = await elevenlabs(voice, model, text);
        type = "audio/mpeg";
        await writeFile(mp3, audio);
      } catch (err) {
        console.warn(`[wicket] elevenlabs unavailable (${err instanceof Error ? err.message : err}); Gemini speaks instead`);
        audio = await speakWithGemini(text);
        type = "audio/wav";
        await writeFile(wav, audio);
      }
    }
    return new Response(new Uint8Array(audio), {
      headers: { "content-type": type, "cache-control": "private, max-age=86400" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
