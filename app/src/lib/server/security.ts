import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const newToken = (bytes = 24) => randomBytes(bytes).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export function tokenMatches(token: string | null | undefined, hash: string) {
  if (!token) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function ipHash(req: Request) {
  const ip =
    req.headers.get("fly-client-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";
  return createHash("sha256")
    .update(`${process.env.WICKET_SECRET ?? "wicket"}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}

export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

// Audio is written to the Sprite's persistent disk before any processing starts.
const DATA_DIR = () => process.env.DATA_DIR ?? path.join(process.cwd(), ".data");
const MAX_AUDIO = 8 * 1024 * 1024;
const AUDIO_TYPES = /^audio\/(webm|ogg|mp4|mpeg|wav|x-wav|aac|m4a|x-m4a)(;.*)?$/;

export async function saveAudio(file: File, prefix: string) {
  if (file.size === 0) throw new HttpError(400, "That recording came through empty. Try again, or write it down instead.");
  if (file.size > MAX_AUDIO) throw new HttpError(413, "That recording is too long. Keep it under three minutes.");
  if (file.type && !AUDIO_TYPES.test(file.type)) throw new HttpError(415, "That file isn't audio the Keeper can hear.");
  const dir = path.join(DATA_DIR(), "audio");
  await mkdir(dir, { recursive: true });
  const ext = file.type.includes("mp4") || file.type.includes("m4a") ? "m4a" : file.type.includes("ogg") ? "ogg" : file.type.includes("wav") ? "wav" : "webm";
  const p = path.join(dir, `${prefix}-${Date.now()}.${ext}`);
  await writeFile(p, Buffer.from(await file.arrayBuffer()));
  return p;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function errorResponse(err: unknown) {
  if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
  console.error("[wicket] unhandled", err);
  return Response.json({ error: "Something jammed in the works. Try again in a moment." }, { status: 500 });
}
