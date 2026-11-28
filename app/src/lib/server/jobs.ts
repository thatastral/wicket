import "server-only";
import { db, type Job } from "./db";

export type JobKind =
  | "transcribe" // { submissionId, stage: "case" | "challenge" }
  | "evaluate" // { submissionId }
  | "rule" // { submissionId }
  | "notify" // { submissionId, notificationId, channel }
  | "email_visitor" // { submissionId, messageId }
  | "relay_visitor_reply"; // { submissionId, messageId }

export async function enqueue(kind: JobKind, payload: Record<string, unknown>, delayMs = 0) {
  const job = await db.insert<Job>("jobs", {
    kind,
    payload,
    max_attempts: 8,
    run_after: new Date(Date.now() + delayMs).toISOString(),
  });
  // Nudge the in-process worker so the visitor doesn't wait for the next tick.
  globalThis.__wicketWake?.();
  return job;
}

export class PermanentError extends Error {}

export function isRetryable(err: unknown) {
  if (err instanceof PermanentError) return false;
  if (err && typeof err === "object" && "retryable" in err) return Boolean((err as { retryable: unknown }).retryable);
  return true;
}

/** 10s, 20s, 40s … capped at 5 min: eight attempts span about 15 minutes, enough to ride out an outage. */
export const backoffMs = (attempts: number) => Math.min(10_000 * 2 ** (attempts - 1), 5 * 60_000);

declare global {
  var __wicketWake: (() => void) | undefined;
  var __wicketWorker: boolean | undefined;
}
