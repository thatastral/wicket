import "server-only";
import { readFile } from "node:fs/promises";
import { connector, connectorJson } from "./connectors";

type Transcript = { id: string; status: "queued" | "processing" | "completed" | "error"; text?: string; error?: string };

export class TranscriptionError extends Error {
  constructor(message: string, public retryable: boolean) {
    super(message);
  }
}

const MAX_UPLOAD = 8 * 1024 * 1024; // Sprites AssemblyAI connector limit

/** Upload audio and transcribe it with AssemblyAI (through the Sprites connector). */
export async function transcribeFile(path: string, opts: { timeoutMs?: number } = {}) {
  const audio = await readFile(path);
  if (audio.byteLength === 0) throw new TranscriptionError("empty recording", false);
  if (audio.byteLength > MAX_UPLOAD) throw new TranscriptionError("recording too large", false);

  const upload = await connector("assemblyai", "/v2/upload", {
    method: "POST",
    headers: { "content-type": "application/octet-stream" },
    body: audio,
    timeoutMs: 60_000,
  }).then((r) => r.json() as Promise<{ upload_url: string }>);

  const models = (process.env.ASSEMBLYAI_SPEECH_MODELS || "assemblyai-stt-3-7")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  const created = await connectorJson<Transcript>("assemblyai", "/v2/transcript", {
    method: "POST",
    json: {
      audio_url: upload.upload_url,
      speech_models: models,
      language_detection: true,
      punctuate: true,
      format_text: true,
      disfluencies: false,
    },
  });

  const deadline = Date.now() + (opts.timeoutMs ?? 90_000);
  let t = created;
  while (t.status === "queued" || t.status === "processing") {
    if (Date.now() > deadline) throw new TranscriptionError("transcription timed out", true);
    await new Promise((r) => setTimeout(r, 1200));
    t = await connectorJson<Transcript>("assemblyai", `/v2/transcript/${created.id}`);
  }
  if (t.status === "error") throw new TranscriptionError(t.error ?? "transcription failed", false);
  const text = (t.text ?? "").trim();
  if (!text) throw new TranscriptionError("no speech detected", false);
  return text;
}
