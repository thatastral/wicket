import "server-only";
import { cookies } from "next/headers";
import { db, type Recipient, type Submission } from "./db";
import { HttpError, tokenMatches } from "./security";

export const OWNER_COOKIE = "wicket_owner";

export async function setOwnerCookie(recipientId: string, token: string) {
  const jar = await cookies();
  jar.set(OWNER_COOKIE, `${recipientId}.${token}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
}

export async function currentOwner(): Promise<Recipient | null> {
  const raw = (await cookies()).get(OWNER_COOKIE)?.value;
  if (!raw) return null;
  const dot = raw.indexOf(".");
  if (dot < 0) return null;
  const id = raw.slice(0, dot);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.one<Recipient>("recipients", { id });
  return r && tokenMatches(raw.slice(dot + 1), r.owner_token_hash) ? r : null;
}

export async function requireOwner() {
  const r = await currentOwner();
  if (!r) throw new HttpError(401, "Your office key is missing. Open the link from your welcome email.");
  return r;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function loadSubmission(id: string) {
  if (!UUID.test(id)) throw new HttpError(404, "No such case on file.");
  const s = await db.one<Submission>("submissions", { id });
  if (!s) throw new HttpError(404, "No such case on file.");
  return s;
}

/** Visitors hold a per-submission token returned when they submit. */
export async function requireVisitor(id: string, token: string | null) {
  const s = await loadSubmission(id);
  if (!tokenMatches(token, s.visitor_token_hash)) throw new HttpError(403, "That case slip doesn't match.");
  return s;
}

/** Review pages accept the emailed review token, or the owner's office cookie. */
export async function requireReviewer(id: string, token: string | null) {
  const s = await loadSubmission(id);
  if (tokenMatches(token, s.review_token_hash)) return s;
  const owner = await currentOwner();
  if (owner && owner.id === s.recipient_id) return s;
  throw new HttpError(403, "This case file is sealed. Open it from your notification or your office.");
}
