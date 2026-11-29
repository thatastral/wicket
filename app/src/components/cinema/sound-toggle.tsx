"use client";

import { useSyncExternalStore } from "react";
import { sfx } from "@/lib/sound";
import { Icon } from "@/components/game/icon";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));

/** A square speaker button in the corner: always visible, so sound can never be silently off. */
export function SoundToggle({ className = "" }: { className?: string }) {
  const on = useSyncExternalStore(subscribe, () => sfx.enabled, () => true);
  return (
    <button
      type="button"
      onClick={() => {
        sfx.toggle();
        listeners.forEach((l) => l());
      }}
      aria-pressed={on}
      aria-label={on ? "Turn sound off" : "Turn sound on"}
      title={on ? "Sound on" : "Sound off"}
      className={`chunk grid size-11 shrink-0 place-items-center rounded-[14px] bg-[linear-gradient(180deg,#3a322b,#221c18)] text-cream transition-[transform,filter] duration-100 ease-out hover:brightness-110 active:translate-y-[3px] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-gold sm:size-12 ${className}`}
    >
      <Icon name={on ? "ui-speaker-high" : "ui-speaker-slash"} className={`size-6 drop-shadow-[0_2px_0_rgba(0,0,0,.6)] ${on ? "" : "text-cream/60"}`} />
    </button>
  );
}
