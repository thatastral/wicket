"use client";

import { useSyncExternalStore } from "react";
import { sfx } from "@/lib/sound";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));

/** A small speaker in the corner: always visible, so sound can never be silently off. */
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
      className={`group inline-flex min-h-11 items-center gap-2 font-type text-[13px] text-paper/75 transition-colors hover:text-paper ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fillOpacity=".15" />
        {on ? (
          <>
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
            <path d="M18 6.5a7.8 7.8 0 0 1 0 11" />
          </>
        ) : (
          <path d="m16 9.5 5 5m0-5-5 5" />
        )}
      </svg>
      <span>{on ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
