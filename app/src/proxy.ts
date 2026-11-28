import { NextResponse, type NextRequest } from "next/server";

/**
 * Unknown doors get a real 404. The door page streams, so it can't change its status once
 * it starts; here, before rendering, we ask the gate API whether the door exists and send
 * missing ones to the not-found page (which Next serves with a 404).
 */
export async function proxy(req: NextRequest) {
  const slug = req.nextUrl.pathname.split("/")[2] ?? "";
  if (!slug || slug === "demo") return NextResponse.next();
  try {
    const port = process.env.PORT || "8080";
    const res = await fetch(`http://127.0.0.1:${port}/api/gate/${encodeURIComponent(slug)}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 404) return NextResponse.rewrite(new URL("/no-such-door", req.url));
  } catch {
    // If the check itself fails, let the page decide; never block a real door on a hiccup.
  }
  return NextResponse.next();
}

export const config = { matcher: ["/w/:slug"] };
