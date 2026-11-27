import "server-only";
import { connectorJson } from "./connectors";

const MODEL = () => process.env.GEMINI_MODEL || "gemini-2.5-flash";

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
  const res = await connectorJson<GeminiResponse>(
    "gemini",
    `/v1beta/models/${MODEL()}:generateContent`,
    { method: "POST", json: body, timeoutMs: 60_000 },
  );
  const text = res.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) {
    throw new Error(
      `Gemini returned no content (${res.promptFeedback?.blockReason ?? res.candidates?.[0]?.finishReason ?? "unknown"})`,
    );
  }
  return JSON.parse(text) as T;
}
