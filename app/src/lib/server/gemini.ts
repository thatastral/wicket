import "server-only";
import { ConnectorError, connectorJson } from "./connectors";

const MODEL = () => process.env.GEMINI_MODEL || "gemini-2.5-flash";
/** Tried when the main model is rate-limited or down, so a busy minute never stalls a case. */
const FALLBACK = () => process.env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash-lite";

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
  return JSON.parse(await generate(body)) as T;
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

async function generate(body: unknown, timeoutMs = 60_000): Promise<string> {
  const models = [...new Set([MODEL(), FALLBACK()])];
  let last: unknown;
  for (const model of models) {
    try {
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
      return text;
    } catch (err) {
      last = err;
      // Only a busy or broken model is worth a second try; a bad request fails the same way twice.
      if (!(err instanceof ConnectorError && err.retryable)) throw err;
      console.warn(`[wicket] gemini ${model} unavailable (${err.status}), trying the next model`);
    }
  }
  throw last;
}
