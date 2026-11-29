import "server-only";
import { ConnectorError, connectorJson } from "./connectors";

const MODEL = () => process.env.GEMINI_MODEL || "gemini-3.8-flash";
/** Tried when the main model is rate-limited or down, so a busy minute never stalls a case. */
const FALLBACK = () => process.env.GEMINI_FALLBACK_MODEL || "gemini-3.1-flash-lite";

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
};

/** Structured JSON generation with Gemini, called through the Sprites "Google Gemini" connector. */
export async function generateJson<T>(opts: {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  temperature?: number;
  /** Use the quick model first (for light calls like picking a question); the main model backs it up. */
  quick?: boolean;
}): Promise<T> {
  const body = {
    systemInstruction: { parts: [{ text: opts.system }] },
    contents: [{ role: "user", parts: [{ text: opts.user }] }],
    generationConfig: {
      temperature: opts.temperature ?? 0.4,
      responseMimeType: "application/json",
      responseSchema: opts.schema,
    },
  };
  return JSON.parse(await generate(body, 60_000, opts.quick)) as T;
}

/** Plain text from Gemini, with optional inline media (used to transcribe audio). */
export async function generateText(opts: { system: string; parts: Part[]; temperature?: number; timeoutMs?: number }) {
  return generate(
    {
      systemInstruction: { parts: [{ text: opts.system }] },
      contents: [{ role: "user", parts: opts.parts }],
      generationConfig: { temperature: opts.temperature ?? 0 },
    },
    opts.timeoutMs,
  );
}

async function generate(body: unknown, timeoutMs = 60_000, quick = false): Promise<string> {
  // Low thinking keeps each ruling to a few seconds; if a model rejects the setting, retry without it.
  const fast = (b: unknown) => {
    const o = b as { generationConfig?: Record<string, unknown> };
    return { ...o, generationConfig: { ...(o.generationConfig ?? {}), thinkingConfig: { thinkingLevel: "low" } } };
  };
  try {
    return await generateOnce(fast(body), timeoutMs, quick);
  } catch (err) {
    if (err instanceof ConnectorError && err.status === 400 && /thinking/i.test(err.message)) return generateOnce(body, timeoutMs, quick);
    throw err;
  }
}

async function generateOnce(body: unknown, timeoutMs: number, quick = false): Promise<string> {
  const models = [...new Set(quick ? [FALLBACK(), MODEL()] : [MODEL(), FALLBACK()])];
  let last: unknown;
  for (const model of models) {
    try {
      const t0 = Date.now();
      const res = await connectorJson<GeminiResponse>("gemini", `/v1beta/models/${model}:generateContent`, {
        method: "POST",
        json: body,
        timeoutMs,
      });
      const text = res.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      if (!text) {
        throw new Error(
          `Gemini returned no content (${res.promptFeedback?.blockReason ?? res.candidates?.[0]?.finishReason ?? "unknown"})`,
        );
      }
      console.log(`[wicket] gemini ${model} ${Date.now() - t0}ms`);
      return text;
    } catch (err) {
      last = err;
      // A busy, broken or retired model is worth a second try; a bad request fails the same way twice.
      if (!(err instanceof ConnectorError && (err.retryable || err.status === 404))) throw err;
      console.warn(`[wicket] gemini ${model} unavailable (${err.status}), trying the next model`);
    }
  }
  throw last;
}

/**
 * The Keeper's voice when ElevenLabs can't be reached: Gemini speech, returned as a WAV.
 * Gemini sends raw 24kHz 16-bit mono PCM, so we add the header ourselves.
 */
export async function speakWithGemini(text: string) {
  const model = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";
  const res = await connectorJson<{ candidates?: { content?: { parts?: { inlineData?: { data: string; mimeType?: string } }[] } }[] }>(
    "gemini",
    `/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      timeoutMs: 45_000,
      json: {
        contents: [{ parts: [{ text: `Read this in the voice of a dry, fussy, elderly gatekeeper with a slow, theatrical cadence: ${text}` }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: process.env.GEMINI_TTS_VOICE || "Algenib" } } },
        },
      },
    },
  );
  const data = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
  if (!data) throw new Error("Gemini returned no audio");
  const pcm = Buffer.from(data, "base64");
  if (pcm.subarray(0, 4).toString("ascii") === "RIFF") return pcm; // already a WAV
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(24000, 24);
  header.writeUInt32LE(48000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}
