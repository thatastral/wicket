import { NextResponse } from "next/server";
import { db, type Recipient } from "@/lib/server/db";
import { setOwnerCookie, OWNER_COOKIE } from "@/lib/server/auth";
import { appUrl, tokenMatches } from "@/lib/server/security";

/** Office key link: /api/session?r=<recipientId>&k=<token> sets the owner cookie. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("r") ?? "";
  const key = url.searchParams.get("k") ?? "";
  const r = /^[0-9a-f-]{36}$/i.test(id) ? await db.one<Recipient>("recipients", { id }) : null;
  if (!r || !tokenMatches(key, r.owner_token_hash)) {
    return NextResponse.redirect(`${appUrl()}/office?error=key`);
  }
  await setOwnerCookie(r.id, key);
  return NextResponse.redirect(`${appUrl()}/office`);
}

/** Sign out of the office on this device. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(OWNER_COOKIE);
  return res;
}
