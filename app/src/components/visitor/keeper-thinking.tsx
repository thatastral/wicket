"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { VisitorStatus } from "@/lib/client/gate";
import { Icon } from "@/components/game/icon";

type Step = { label: string; until: number };

// Rough timings from live cases, in seconds. They drive the bar between real status changes.
const FIRST: Step[] = [
  { label: "Case received", until: 2 },
  { label: "Writing down every word", until: 6 },
  { label: "Reading it against the house rules", until: 11 },
  { label: "Deciding what to ask, or how to rule", until: 14 },
];
const SECOND: Step[] = [
  { label: "Answer and proof received", until: 2 },
  { label: "Writing down your answer", until: 7 },
  { label: "Weighing it with your first plea", until: 15 },
  { label: "Filing the ruling", until: 19 },
];

/**
 * A HUD card hovering in front of the Keeper: what he's doing, how far along, about how long.
 */
export function KeeperThinking({ status, stage, since }: { status: VisitorStatus; stage: string; since: number }) {
  const reduce = useReducedMotion();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  const second = stage === "deliberating";
  const steps = second ? SECOND : FIRST;
  const total = steps[steps.length - 1].until;
  const elapsed = since ? Math.max(0, (now - since) / 1000) : 0;

  // Real status sets a floor; time fills in the rest so the bar never sits still.
  const floor = second ? 0 : status === "listening" ? 1 : status === "reading" ? 2 : 0;
  let idx = steps.findIndex((s) => elapsed < s.until);
  if (idx === -1) idx = steps.length - 1;
  idx = Math.max(idx, floor);
  const pct = Math.min(96, (elapsed / total) * 100);
  const left = Math.max(0, Math.ceil(total - elapsed));

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.8 }}
      className="panel-game pointer-events-none fixed top-[max(76px,calc(env(safe-area-inset-top)+64px))] left-1/2 z-40 w-[min(380px,calc(100vw-32px))] -translate-x-1/2 px-4 pt-3.5 pb-3 sm:top-[104px]"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5">
          <span className="relative grid size-8 shrink-0 place-items-center rounded-[10px] border-[2.5px] border-line bg-[linear-gradient(180deg,#3f9a68,#23613f)] text-[#d9ffe8]">
            <Icon name="hourglass" className={`size-[18px] ${reduce ? "" : "animate-[spin_3s_steps(8)_infinite]"}`} />
          </span>
          <span className="font-game text-[18px] leading-none text-[#fffaf0]">The Keeper is thinking</span>
        </span>
        <span className="font-ui text-[13px] font-semibold text-gold tabular-nums">{left > 0 ? `~${left}s left` : "Almost there"}</span>
      </div>
      <p className="mt-2 font-ui text-[13px] leading-[18px] font-medium text-cream/60">The Keeper, Wicket&apos;s AI agent, is reading your case.</p>
      <ol className="mt-2.5 space-y-1">
        {steps.map((s, i) => (
          <li
            key={s.label}
            className={`flex items-center gap-2.5 font-ui text-[14px] leading-5 font-medium transition-colors duration-300 ${
              i < idx ? "text-cream/55" : i === idx ? "text-[#fffaf0]" : "text-cream/30"
            }`}
          >
            <span className="grid w-4 shrink-0 place-items-center" aria-hidden>
              {i < idx ? (
                <Icon name="ui-check" className="size-4 text-jade" />
              ) : i === idx ? (
                <span className="size-2 rounded-full bg-gold shadow-[0_0_8px_rgba(255,210,90,.8)] motion-safe:animate-pulse" />
              ) : (
                <span className="size-1.5 rounded-full bg-cream/30" />
              )}
            </span>
            {s.label}
            {i < idx && <span className="sr-only">(done)</span>}
          </li>
        ))}
      </ol>
      <div className="mt-3 h-3.5 overflow-hidden rounded-full border-[2.5px] border-line bg-[#0f0c0a] shadow-[inset_0_2px_0_rgba(0,0,0,.6)]">
        <div
          className="h-full rounded-full bg-[linear-gradient(180deg,var(--color-jade-hi),var(--color-jade))] shadow-[inset_0_1px_0_rgba(255,255,255,.5)] transition-[width] duration-500 ease-out"
          style={{ width: `${Math.max(4, pct)}%` }}
        />
      </div>
      <p className="mt-1.5 font-ui text-[12px] font-medium text-cream/45 tabular-nums">{Math.floor(elapsed)}s so far</p>
    </motion.div>
  );
}
