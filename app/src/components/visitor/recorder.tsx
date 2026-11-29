"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { useRecorder } from "@/lib/client/use-recorder";
import { Icon } from "@/components/game/icon";

type Rec = ReturnType<typeof useRecorder>;

export const mmss = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** A ten-segment level meter: the only "waveform" this office owns. */
function LevelMeter({ level, live }: { level: number; live: boolean }) {
  const lit = live ? Math.round(Math.min(level, 1) * 10) : 0;
  return (
    <div aria-hidden className="flex h-[52px] items-end gap-[3px] rounded-[12px] border-[3px] border-line bg-[#0f0c0a] px-2.5 py-2 shadow-[inset_0_3px_0_rgba(0,0,0,.6)]">
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className="w-[5px] rounded-[2px] transition-[background-color,opacity] duration-75"
          style={{
            height: `${30 + i * 7}%`,
            background: i < lit ? (i >= 8 ? "#ff8a7a" : i >= 6 ? "#ffd25a" : "#4fd18b") : "rgba(255,250,240,.12)",
          }}
        />
      ))}
    </div>
  );
}

const MicGlyph = ({ live }: { live: boolean }) => (
  <AnimatePresence mode="wait" initial={false}>
    <motion.span
      key={live ? "stop" : "mic"}
      className="grid place-items-center"
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.5, opacity: 0 }}
      transition={{ duration: 0.12 }}
    >
      <Icon name={live ? "ui-stop" : "ui-microphone"} className="size-[22px] drop-shadow-[0_2px_0_rgba(0,0,0,.35)]" />
    </motion.span>
  </AnimatePresence>
);

/** The ember record button. `compact` hides the label on phones (used in the one-row answer bar). */
export function RecordButton({ rec, idleLabel, compact = false, autoFocus = true }: { rec: Rec; idleLabel: string; compact?: boolean; autoFocus?: boolean }) {
  const live = rec.state === "recording";
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (autoFocus) btn.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  const label = rec.state === "asking" ? "Allow the mic…" : live ? "Stop" : rec.state === "done" ? "Again" : idleLabel;
  return (
    <button
      ref={btn}
      type="button"
      onClick={() => (live ? rec.stop() : rec.start())}
      disabled={rec.state === "asking"}
      aria-pressed={live}
      aria-label={compact ? label : undefined}
      className={`btn-game btn-ember relative shrink-0 gap-2.5! rounded-[14px]! text-[20px]! ${
        compact ? "size-[50px] min-h-0! p-0! sm:size-auto sm:min-h-[56px]! sm:py-0! sm:pr-5! sm:pl-2!" : "min-h-[56px]! py-0! pr-5! pl-2!"
      }`}
    >
      {live && (
        <motion.span
          aria-hidden
          className="absolute -inset-[3px] rounded-[16px] border-[3px] border-[#ff8a7a]"
          animate={{ scale: [1, 1.12], opacity: [0.8, 0] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
        />
      )}
      <span className={`grid size-10 place-items-center rounded-[10px] bg-black/20 ${compact ? "max-sm:bg-transparent" : ""}`}>
        <MicGlyph live={live} />
      </span>
      <span className={compact ? "hidden sm:inline" : ""}>{label}</span>
    </button>
  );
}

/** Record controls for the plea: button, level meter, time, and the way out to typing. */
export function RecorderBar({ rec, idleLabel = "Start speaking", onWrite }: { rec: Rec; idleLabel?: string; onWrite?: () => void }) {
  const live = rec.state === "recording";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <RecordButton rec={rec} idleLabel={idleLabel} />
      <LevelMeter level={rec.level} live={live} />
      <div className="font-ui text-[14px] font-semibold opacity-80 tabular-nums" aria-live="off">
        {live ? (
          <span className="inline-flex items-center gap-2">
            <span className="size-2 rounded-full bg-[#ff8a7a] motion-safe:animate-pulse" aria-hidden />
            {mmss(rec.elapsed)} <span className="opacity-60">/ {mmss(rec.maxMs)}</span>
          </span>
        ) : rec.state === "done" ? (
          <span>Recorded {mmss(rec.elapsed)}</span>
        ) : null}
      </div>
      {onWrite && !live && <TypeInstead onClick={onWrite} />}
    </div>
  );
}

export function TypeInstead({ onClick, label = "Type it instead", icon = "ui-keyboard" }: { onClick: () => void; label?: string; icon?: "ui-keyboard" | "ui-microphone" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center gap-2 rounded-[10px] px-2 font-game text-[17px] opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-3 focus-visible:outline-gold"
    >
      <Icon name={icon} className="size-5" />
      {label}
    </button>
  );
}

/** What the Keeper has heard so far, appearing live in a dark well. */
export function LiveWords({ heard, interim, placeholder, compact = false }: { heard: string; interim: string; placeholder: string; compact?: boolean }) {
  const empty = !heard && !interim;
  return (
    <p
      className={`max-h-[28vh] overflow-y-auto overscroll-contain rounded-[14px] border-[3px] border-line bg-[#0f0c0a] px-4 py-3 font-ui text-[16px] leading-[25px] font-medium text-[#fffaf0] shadow-[inset_0_3px_0_rgba(0,0,0,.6)] sm:text-[17px] sm:leading-[27px] ${
        compact ? "min-h-[56px]" : "min-h-[104px]"
      }`}
      aria-live="polite"
    >
      {empty ? (
        <span className="text-cream/45">{placeholder}</span>
      ) : (
        <>
          {heard} <span className="text-cream/50">{interim}</span>
          <span className="ml-0.5 inline-block h-[18px] w-[8px] translate-y-[3px] rounded-[2px] bg-jade motion-safe:animate-pulse" aria-hidden />
        </>
      )}
    </p>
  );
}
