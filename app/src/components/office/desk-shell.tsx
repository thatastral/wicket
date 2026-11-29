"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { MotionConfig, motion } from "motion/react";
import { WicketWordmark } from "@/components/brand/wicket-mark";
import { Icon, type IconName } from "@/components/game/icon";
import { GameTag } from "@/components/game/kit";

/** Small spring used for every entrance on the owner's side. Reduced motion falls back to a fade (MotionConfig). */
export const springIn = { type: "spring", stiffness: 420, damping: 34, mass: 0.9 } as const;

/**
 * The owner's side of the door, in the arcade-noir language: a dark room lit by one warm lamp,
 * chunky outlined panels, game tabs and Lilita One titles.
 */
export function DeskShell({ children, nav, aside }: { children: ReactNode; nav?: ReactNode; aside?: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh overflow-x-clip bg-[#100c0a] font-ui font-medium text-[#fffaf0]">
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0"
          style={{
            backgroundImage: "url(/assets/ph/tex/desk_diff.jpg)",
            backgroundSize: "900px",
            filter: "brightness(.16) saturate(.7)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 45% at 50% 0%, rgba(255,190,110,.16), transparent 70%), radial-gradient(ellipse 40% 40% at 85% 100%, rgba(79,209,139,.08), transparent 70%), radial-gradient(ellipse at 50% 50%, transparent 45%, rgba(0,0,0,.7) 100%)",
          }}
        />

        <header className="relative z-10 mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 gap-y-4 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-2 sm:px-6 sm:pt-6">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-[10px] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-gold" aria-label="Wicket home">
            <WicketWordmark className="text-[30px] sm:text-[34px]" />
          </Link>
          {nav}
        </header>

        <div className="relative z-10 mx-auto grid max-w-[1240px] gap-6 px-4 pt-5 pb-[max(6rem,env(safe-area-inset-bottom))] sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          <main className="min-w-0">{children}</main>
          {aside && <aside className="min-w-0">{aside}</aside>}
        </div>
      </div>
    </MotionConfig>
  );
}

/** The office nav: four chunky game tabs. On phones it takes its own row and fits 360px. */
export function DeskNav({ items, current }: { items: { href: string; label: string; icon: IconName; badge?: number }[]; current: string }) {
  return (
    <nav aria-label="Office" className="grid w-full grid-cols-4 gap-1.5 sm:flex sm:w-auto sm:gap-2">
      {items.map((it) => {
        const on = it.href === current;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={on ? "page" : undefined}
            className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-[14px] border-[3px] border-line px-1 font-game text-[13px] leading-none transition-[transform,filter,box-shadow] duration-150 ease-[cubic-bezier(.2,0,0,1)] select-none hover:brightness-110 active:translate-y-[3px] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-gold sm:min-h-12 sm:flex-row sm:gap-2 sm:px-4 sm:text-[17px] ${
              on
                ? "bg-[linear-gradient(180deg,var(--color-jade-hi),var(--color-jade)_55%,#36b673)] text-jade-ink shadow-[inset_0_3px_0_rgba(255,255,255,.5),0_4px_0_var(--color-line)] active:shadow-[inset_0_3px_0_rgba(255,255,255,.5),0_1px_0_var(--color-line)]"
                : "bg-[linear-gradient(180deg,#3a322b,#221c18)] text-cream shadow-[inset_0_2px_0_rgba(255,255,255,.12),0_4px_0_rgba(0,0,0,.6)] active:shadow-[inset_0_2px_0_rgba(255,255,255,.12),0_1px_0_rgba(0,0,0,.6)]"
            }`}
          >
            <Icon name={it.icon} className={`size-5 shrink-0 ${on ? "" : "text-gold"}`} />
            <span className="text-center whitespace-nowrap">{it.label}</span>
            {it.badge ? <GameTag className="absolute -top-2.5 -right-1.5 h-5! px-1.5! text-[12px]! tabular-nums">{it.badge}</GameTag> : null}
          </Link>
        );
      })}
    </nav>
  );
}

/** A page heading: a small jade kicker over an outlined game title. */
export function PageHead({ kicker, title, children }: { kicker: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="font-game text-[17px] text-jade-hi">{kicker}</p>
        <h1 className="title-game mt-1 text-[40px] text-cream sm:text-[52px]">{title}</h1>
      </div>
      {children}
    </div>
  );
}

/** A banner label that sits on a panel's top edge, like a game card's name plate. */
export function PanelBanner({ children, tone = "jade", icon }: { children: ReactNode; tone?: "jade" | "gold" | "ember" | "dark"; icon?: IconName }) {
  const bg = {
    jade: "bg-[linear-gradient(180deg,var(--color-jade-hi),var(--color-jade))] text-jade-ink",
    gold: "bg-[linear-gradient(180deg,#ffe48a,var(--color-gold))] text-[#3a2405]",
    ember: "bg-[linear-gradient(180deg,#ff8a7a,var(--color-ember))] text-white",
    dark: "bg-[linear-gradient(180deg,#3a322b,#221c18)] text-cream",
  }[tone];
  return (
    <span className={`absolute -top-[17px] left-5 inline-flex h-8 items-center gap-1.5 rounded-[10px] border-[3px] border-line px-3 font-game text-[16px] leading-none shadow-[inset_0_2px_0_rgba(255,255,255,.35),0_3px_0_rgba(0,0,0,.55)] ${bg}`}>
      {icon && <Icon name={icon} className="size-4" />}
      {children}
    </span>
  );
}

/** A small label inside a panel. */
export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`font-game text-[15px] leading-tight text-gold ${className}`}>{children}</p>;
}

/** Status tags. Distinguished by words (and colour), never colour alone. */
export function Chip({ tone, children }: { tone: "new" | "replied" | "deferred" | "declined" | "held" | "live" | "waiting" | "off"; children: ReactNode }) {
  const map = { new: "gold", replied: "jade", deferred: "dark", declined: "ember", held: "gold", live: "jade", waiting: "gold", off: "dark" } as const;
  return <GameTag tone={map[tone]}>{children}</GameTag>;
}

const IN_PROGRESS = ["received", "transcribing", "evaluating", "challenge", "deliberating", "needs_text"];

/** The case's ruling as a tag: Granted (jade), Not today (ember), In progress (dark). */
export function RulingTag({ status }: { status: string }) {
  if (status === "surfaced")
    return (
      <GameTag tone="jade" className="gap-1">
        <Icon name="checked-shield" className="size-3.5" />
        Granted
      </GameTag>
    );
  if (status === "declined")
    return (
      <GameTag tone="ember" className="gap-1">
        <Icon name="cancel" className="size-3.5" />
        Not today
      </GameTag>
    );
  if (status === "failed") return <GameTag tone="dark">Not reviewed</GameTag>;
  if (IN_PROGRESS.includes(status))
    return (
      <GameTag tone="dark" className="gap-1">
        <Icon name="hourglass" className="size-3.5" />
        In progress
      </GameTag>
    );
  return <GameTag tone="dark">Received</GameTag>;
}

export function UrgentTag() {
  return (
    <GameTag tone="gold" className="gap-1">
      <Icon name="stopwatch" className="size-3.5" />
      Time-sensitive
    </GameTag>
  );
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}

/** Score out of 100 shown as a row of five medals, like a card's rarity. */
export function MedalRow({ score, className = "size-6" }: { score: number; className?: string }) {
  const lit = Math.max(0, Math.min(5, Math.round(score / 20)));
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${lit} of 5 medals`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name="star-medal" className={`${className} ${i < lit ? "text-gold drop-shadow-[0_2px_0_rgba(0,0,0,.6)]" : "text-white/12"}`} />
      ))}
    </span>
  );
}

/** Wrapper for a list item or panel that springs in. */
export const Rise = motion.div;
