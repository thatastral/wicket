import { connectorMode } from "@/lib/server/connectors";
import { db } from "@/lib/server/db";
import { emailReady, telegramReady } from "@/lib/server/channels";

import { connection } from "next/server";

/** Is the Keeper at his desk? Shows how each connector is wired (gateway = Sprites connector). */
export async function GET() {
  await connection();
  let database = "ok";
  let queue: Record<string, number> = {};
  try {
    const jobs = await db.raw<{ status: string }[]>("jobs?select=status&status=in.(queued,running,dead)&limit=1000");
    queue = jobs.reduce<Record<string, number>>((a, j) => ((a[j.status] = (a[j.status] ?? 0) + 1), a), {});
  } catch (e) {
    database = e instanceof Error ? e.message.slice(0, 200) : "error";
  }
  return Response.json({
    ok: database === "ok",
    keeper: globalThis.__wicketWorker ? "at his desk" : "away",
    database,
    queue,
    connectors: {
      gemini: connectorMode("gemini"),
      assemblyai: connectorMode("assemblyai"),
      pushover: connectorMode("pushover"),
      supabase: connectorMode("supabase"),
      agentmail: connectorMode("agentmail"),
      elevenlabs: connectorMode("elevenlabs"),
    },
    channels: { email: emailReady(), telegram: telegramReady() },
  });
}
