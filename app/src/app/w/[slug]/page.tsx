import { notFound } from "next/navigation";
import { VisitorJourney } from "@/components/visitor/visitor-journey";
import { db, type Recipient } from "@/lib/server/db";
import { isConfigured } from "@/lib/server/connectors";

// Each door is looked up per request (a quick DB read), so the route blocks rather than streams.
export const instant = false;

const DEMO = { slug: "demo", name: "R. Halloway", title: "Founder, Halloway & Co.", mustInclude: ["what you need", "why now"] };

async function load(slug: string) {
  if (slug === "demo") return DEMO;
  if (!/^[a-z0-9-]{3,40}$/.test(slug) || !isConfigured("supabase")) return null;
  const r = await db.one<Recipient>("recipients", { slug }).catch(() => null);
  if (!r || !r.published) return null;
  return { slug: r.slug, name: r.display_name, title: r.title, mustInclude: r.criteria?.mustInclude ?? [] };
}

export async function generateMetadata(props: PageProps<"/w/[slug]">) {
  const { slug } = await props.params;
  const r = await load(slug);
  // Settle "no such door" here: metadata resolves before the page streams, so the status is a real 404.
  if (!r) notFound();
  return { title: `The door of ${r.name} · Wicket` };
}

export default async function Door(props: PageProps<"/w/[slug]">) {
  const { slug } = await props.params;
  const r = await load(slug);
  if (!r) notFound();
  return <VisitorJourney recipient={r} />;
}
