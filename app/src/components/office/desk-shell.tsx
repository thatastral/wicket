"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { WicketWordmark } from "@/components/brand/wicket-mark";
import { FilmGrain } from "@/components/cinema/film";

/**
 * The owner's side of the door: their own desk, seen from above, under a single lamp.
 * Photographic wood, a pool of light, and everything readable sits on paper.
 */
export function DeskShell({ children, nav, aside }: { children: ReactNode; nav?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-[#0b0806] text-paper">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage: "url(/assets/ph/tex/desk_diff.jpg)",
          backgroundSize: "900px",
          filter: "brightness(.32) saturate(.85) contrast(1.1)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 55% 30%, rgba(255,190,110,.22), transparent 65%), radial-gradient(ellipse at 50% 50%, transparent 40%, rgba(0,0,0,.75) 100%)",
        }}
      />
      <FilmGrain opacity={0.07} />

      <header className="relative z-10 mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-6 pt-6 pb-2">
        <Link href="/" className="text-paper/80 transition-colors hover:text-paper" aria-label="Wicket home">
          <WicketWordmark className="text-[24px]" />
        </Link>
        {nav}
      </header>

      <div className="relative z-10 mx-auto grid max-w-[1240px] gap-8 px-6 pt-6 pb-24 lg:grid-cols-[1fr_300px]">
        <main className="min-w-0">{children}</main>
        {aside && <aside className="hidden lg:block">{aside}</aside>}
      </div>
    </div>
  );
}

export function DeskNav({ items, current }: { items: { href: string; label: string; badge?: number }[]; current: string }) {
  return (
    <nav aria-label="Office" className="flex items-center gap-1 overflow-x-auto">
      {items.map((it) => {
        const on = it.href === current;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={on ? "page" : undefined}
            className={`relative shrink-0 px-3 py-2 font-display text-[17px] font-semibold tracking-[0.06em] uppercase transition-colors ${
              on ? "text-lamp" : "text-paper/70 hover:text-paper"
            }`}
          >
            {it.label}
            {it.badge ? (
              <span className="ml-1.5 rounded-full bg-oxblood px-1.5 py-0.5 align-[2px] font-type text-[11px] text-paper">{it.badge}</span>
            ) : null}
            {on && <span aria-hidden className="absolute inset-x-3 -bottom-0.5 h-px bg-lamp" />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Small brass-on-paper status chips. Distinguished by shape and weight, not colour alone. */
export function Chip({ tone, children }: { tone: "new" | "replied" | "deferred" | "declined" | "held" | "live" | "waiting" | "off"; children: ReactNode }) {
  const styles: Record<string, string> = {
    new: "bg-oxblood text-paper",
    replied: "border border-ink/40 text-ink",
    deferred: "border border-dashed border-ink/50 text-ink/80",
    declined: "bg-ink/10 text-ink/70 line-through decoration-ink/40",
    held: "bg-lamp/70 text-ink",
    live: "bg-[#1f3a2c] text-paper",
    waiting: "border border-dashed border-oxblood/70 text-oxblood",
    off: "bg-ink/10 text-ink/65",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 font-type text-[11px] tracking-[0.12em] uppercase ${styles[tone]}`}>
      {children}
    </span>
  );
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}
