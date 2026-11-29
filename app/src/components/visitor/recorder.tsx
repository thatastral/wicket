"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { useRecorder } from "@/lib/client/use-recorder";

type Rec = ReturnType<typeof useRecorder>;

const mmss = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** An analog VU meter: the needle is the only "waveform" this office owns. */
function VuMeter({ level, live }: { level: number; live: boolean }) {
  const angle = -48 + Math.min(level, 1) * 96;
  return (
    <div className="relative h-[58px] w-[104px] overflow-hidden rounded-t-[60px] rounded-b-[4px] border border-ink/25 bg-[#efe2c0] shadow-[inset_0_2px_6px_rgba(0,0,0,.18)]" aria-hidden>
      <svg viewBox="0 0 104 58" className="absolute inset-0">
        <path d="M14 50 A40 40 0 0 1 90 50" fill="none" stroke="#2a211a" strokeOpacity=".35" strokeWidth="1" />
        <path d="M70 18 A40 40 0 0 1 90 50" fill="none" stroke="#9b2a20" strokeWidth="3" />
        {Array.from({ length: 11 }, (_, i) => {
          const a = (-48 + i * 9.6) * (Math.PI / 180);
          return (
            <line key={i} x1={52 + Math.sin(a) * 34} y1={52 - Math.cos(a) * 34} x2={52 + Math.sin(a) * 40} y2={52 - Math.cos(a) * 40} stroke="#2a211a" strokeOpacity=".5" strokeWidth="1" />
          );
        })}
        <text x="52" y="34" textAnchor="middle" className="fill-ink/45 font-type text-[7px] tracking-[.2em]">VU</text>
      </svg>
      <div
        className="absolute bottom-[6px] left-1/2 h-[44px] w-[1.5px] origin-bottom bg-ink transition-transform duration-75 ease-out"
        style={{ transform: `translateX(-50%) rotate(${live ? angle : -48}deg)` }}
      />
      <div className="absolute bottom-[2px] left-1/2 size-2 -translate-x-1/2 rounded-full bg-ink" />
    </div>
  );
}

export function RecorderBar({
  rec,
  idleLabel = "Start speaking",
  onWrite,
}: {
  rec: Rec;
  idleLabel?: string;
  onWrite?: () => void;
}) {
  const live = rec.state === "recording";
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    btn.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <button
        ref={btn}
        type="button"
        onClick={() => (live ? rec.stop() : rec.start())}
        disabled={rec.state === "asking"}
        aria-pressed={live}
        className="group relative flex items-center gap-3 rounded-full py-1 pr-5 pl-1 font-display text-[20px] font-extrabold tracking-[0.05em] uppercase transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-oxblood disabled:opacity-60"
      >
        <span className="relative grid size-14 place-items-center rounded-full bg-oxblood shadow-[0_3px_0_#5a1510,0_10px_24px_-8px_rgba(155,42,32,.8)] transition-colors group-hover:bg-[#a52a20]">
          {live && (
            <motion.span
              className="absolute inset-0 rounded-full border-2 border-oxblood"
              animate={{ scale: [1, 1.45], opacity: [0.7, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
            />
          )}
          <AnimatePresence mode="wait" initial={false}>
            {live ? (
              <motion.span key="stop" className="size-4 rounded-[2px] bg-paper" initial={{ scale: 0.4 }} animate={{ scale: 1 }} exit={{ scale: 0.4 }} transition={{ duration: 0.12 }} />
            ) : (
              <motion.svg key="mic" viewBox="0 0 24 24" className="size-6 text-paper" initial={{ scale: 0.6 }} animate={{ scale: 1 }} exit={{ scale: 0.6 }} transition={{ duration: 0.12 }} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </motion.svg>
            )}
          </AnimatePresence>
        </span>
        <span className="text-ink">
          {rec.state === "asking" ? "Allow the microphone…" : live ? "Stop" : rec.state === "done" ? "Say it again" : idleLabel}
        </span>
      </button>

      <VuMeter level={rec.level} live={live} />

      <div className="font-type text-[13px] text-ink/70 tabular-nums" aria-live="off">
        {live ? (
          <span className="inline-flex items-center gap-2">
            <span className="size-2 animate-pulse rounded-full bg-oxblood" aria-hidden />
            {mmss(rec.elapsed)} <span className="text-ink/50">/ {mmss(rec.maxMs)}</span>
          </span>
        ) : rec.state === "done" ? (
          <span>Recorded {mmss(rec.elapsed)}</span>
        ) : null}
      </div>

      {onWrite && !live && (
        <button type="button" onClick={onWrite} className="ml-auto inline-flex min-h-11 items-center font-type text-[13px] text-ink/70 underline decoration-ink/30 underline-offset-4 hover:text-ink">
          Rather write it?
        </button>
      )}
    </div>
  );
}

/** What the Keeper has heard so far, appearing as typewritten lines on the notepad. */
export function LiveWords({ heard, interim, placeholder }: { heard: string; interim: string; placeholder: string }) {
  const empty = !heard && !interim;
  return (
    <p className="min-h-[96px] font-type text-[17px] leading-[32px] text-ink" aria-live="polite">
      {empty ? (
        <span className="text-ink/50">{placeholder}</span>
      ) : (
        <>
          {heard} <span className="text-ink/45">{interim}</span>
          <span className="ml-0.5 inline-block h-[18px] w-[9px] translate-y-[3px] animate-pulse bg-ink/70" aria-hidden />
        </>
      )}
    </p>
  );
}
