"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { VisitorStatus } from "@/lib/client/gate";

type Step = { label: string; until: number };

// Rough timings from live cases, in seconds. They drive the bar between real status changes.
const FIRST: Step[] = [
  { label: "Case received", until: 2 },
  { label: "Writing down every word", until: 9 },
  { label: "Reading it against the house rules", until: 20 },
  { label: "Deciding what to ask, or how to rule", until: 26 },
];
const SECOND: Step[] = [
  { label: "Answer and proof received", until: 2 },
  { label: "Writing down your answer", until: 10 },
  { label: "Weighing it with your first plea", until: 24 },
  { label: "Filing the ruling", until: 32 },
];

/**
 * A small pane of glass hovering in front of the Keeper: what he's doing, how far along, about how long.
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
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none fixed left-1/2 z-40 w-[min(340px,88vw)] -translate-x-1/2 rounded-[14px] border border-white/15 bg-white/[0.07] px-4 py-3 text-paper shadow-[0_8px_30px_rgba(0,0,0,.35)] backdrop-blur-md"
      style={{ top: "calc(7vh + 3vh)" }}
    >
      <div className="flex items-center justify-between gap-3 font-type text-[12px] tracking-[0.14em] uppercase">
        <span className="flex items-center gap-2 text-lamp">
          <span className="size-1.5 animate-pulse rounded-full bg-lamp" aria-hidden />
          The Keeper is thinking
        </span>
        <span className="text-paper/60 tabular-nums">{left > 0 ? `~${left}s left` : "Almost there"}</span>
      </div>
      <ol className="mt-2.5 space-y-1">
        {steps.map((s, i) => (
          <li
            key={s.label}
            className={`flex items-center gap-2 font-type text-[13px] leading-5 transition-colors duration-300 ${
              i < idx ? "text-paper/45" : i === idx ? "text-paper" : "text-paper/30"
            }`}
          >
            <span className="w-3 text-center" aria-hidden>
              {i < idx ? "✓" : i === idx ? "›" : "·"}
            </span>
            {s.label}
          </li>
        ))}
      </ol>
      <div className="mt-2.5 h-[3px] overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-lamp/80 transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 font-type text-[12px] text-paper/50 tabular-nums">{Math.floor(elapsed)}s so far</p>
    </motion.div>
  );
}
