import "server-only";
import { connectorJson } from "./connectors";

/** Minimal PostgREST client that works through the Sprites "Supabase Database" connector. */
type Filter = Record<string, string | number | boolean>;

function qs(filter: Filter = {}, extra: Record<string, string> = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filter)) p.set(k, `eq.${v}`);
  for (const [k, v] of Object.entries(extra)) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const db = {
  async select<T>(table: string, filter: Filter = {}, opts: Record<string, string> = {}) {
    return connectorJson<T[]>("supabase", `/rest/v1/${table}${qs(filter, { select: "*", ...opts })}`);
  },

  async one<T>(table: string, filter: Filter): Promise<T | null> {
    const rows = await this.select<T>(table, filter, { limit: "1" });
    return rows[0] ?? null;
  },

  async insert<T>(table: string, row: Record<string, unknown>): Promise<T> {
    const rows = await connectorJson<T[]>("supabase", `/rest/v1/${table}`, {
      method: "POST",
      headers: { prefer: "return=representation" },
      json: row,
    });
    return rows[0];
  },

  /** Insert that ignores conflicts on a unique column. Returns null when the row already existed. */
  async insertIgnore<T>(table: string, row: Record<string, unknown>, onConflict: string) {
    const rows = await connectorJson<T[]>(
      "supabase",
      `/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`,
      {
        method: "POST",
        headers: { prefer: "return=representation,resolution=ignore-duplicates" },
        json: row,
      },
    );
    return rows[0] ?? null;
  },

  async update<T>(table: string, filter: Filter, patch: Record<string, unknown>): Promise<T[]> {
    return connectorJson<T[]>("supabase", `/rest/v1/${table}${qs(filter)}`, {
      method: "PATCH",
      headers: { prefer: "return=representation" },
      json: { ...patch, ...(table === "kv" ? {} : { updated_at: new Date().toISOString() }) },
    });
  },

  async count(table: string, query: string): Promise<number> {
    const rows = await connectorJson<{ id: string }[]>("supabase", `/rest/v1/${table}?select=id&${query}`);
    return rows.length;
  },

  async raw<T>(path: string) {
    return connectorJson<T>("supabase", `/rest/v1/${path}`);
  },

  async rpc<T>(fn: string, args: Record<string, unknown> = {}) {
    return connectorJson<T>("supabase", `/rest/v1/rpc/${fn}`, { method: "POST", json: args });
  },
};

// Row types -------------------------------------------------------------------

export type Criteria = {
  wants: string[];
  avoids: string[];
  mustInclude: string[];
  challengeStyle: string;
  bar: "lenient" | "balanced" | "strict";
  notes?: string;
};

export type Recipient = {
  id: string;
  slug: string;
  display_name: string;
  title: string | null;
  email: string;
  criteria: Criteria | null;
  criteria_transcript: string | null;
  criteria_approved: boolean;
  telegram_chat_id: string | null;
  telegram_link_code: string | null;
  published: boolean;
  owner_token_hash: string;
  created_at: string;
};

export type SubmissionStatus =
  | "received"
  | "transcribing"
  | "evaluating"
  | "challenge"
  | "deliberating"
  | "surfaced"
  | "declined"
  | "needs_text"
  | "failed";

export type Verdict = {
  decision: "qualify" | "challenge" | "decline";
  score: number;
  reasons: string[];
  missing: string[];
  /** Owner email subject, written from the visitor's own words. */
  headline?: string;
  /** What the Keeper tells the visitor, and how they could make a stronger case. */
  feedback?: string;
  improve?: string[];
  /** A short verbatim line from the visitor, shown in the owner's email. */
  quote?: string;
};

export type Submission = {
  id: string;
  recipient_id: string;
  visitor_name: string;
  visitor_email: string;
  status: SubmissionStatus;
  input_mode: "voice" | "text";
  audio_path: string | null;
  transcript: string | null;
  challenge_question: string | null;
  challenge_audio_path: string | null;
  challenge_answer: string | null;
  proof_url: string | null;
  extracted: Record<string, unknown> | null;
  verdict: Verdict | null;
  summary: string | null;
  keeper_line: string | null;
  urgency: "low" | "normal" | "high" | null;
  recipient_status: "new" | "replied" | "declined" | "deferred";
  visitor_token_hash: string;
  review_token_hash: string;
  email_thread_id: string | null;
  last_email_message_id: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  submission_id: string;
  author: "visitor" | "recipient" | "keeper";
  channel: "voice" | "text" | "email" | "review";
  body: string;
  created_at: string;
};

export type Job = {
  id: number;
  kind: string;
  payload: Record<string, unknown>;
  status: string;
  attempts: number;
  max_attempts: number;
};
