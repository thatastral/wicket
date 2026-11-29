"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useProgress } from "@react-three/drei";
import type { DoorPhase } from "./door-scene";
import { FilmGrain, Letterbox, ProjectorVeil } from "@/components/cinema/film";
import { WicketWordmark } from "@/components/brand/wicket-mark";
import { sfx, speak } from "@/lib/sound";
import { SoundToggle } from "@/components/cinema/sound-toggle";

const DoorScene = dynamic(() => import("./door-scene").then((m) => m.DoorScene), { ssr: false });

type Recipient = { name: string; title?: string | null };

export const settle = [0.16, 1, 0.3, 1] as const;

/**
 * Pacing: you can knock as soon as the picture is up. Title holds 0.15–2.1s, then the prompt.
 * Knock → wicket opens at 0.8s → his greeting reads → push through at 2.1s → office at 2.7s.
 */
export function DoorExperience({ recipient, onEnter }: { recipient: Recipient; onEnter?: () => void }) {
  const { active, progress } = useProgress();
  const ready = !active && progress >= 100;
  // Once the door is lit, quietly fetch the office behind it.
  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => import("../shared").then((m) => m.preloadOffice()), 400);
    return () => window.clearTimeout(id);
  }, [ready]);
  const [phase, setPhase] = useState<DoorPhase>("intro");
  const [title, setTitle] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [nudge, setNudge] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (!ready) return;
    sfx.ambience("alley");
    later(0, () => setPhase("idle")); // you can knock the moment the picture is up
    later(150, () => setTitle(true));
    later(2100, () => setTitle(false));
    // If nobody knocks for a moment, the light around the wicket breathes to invite them.
    later(4500, () => setNudge(true));
  }, [ready]);

  const knock = useCallback(() => {
    if (phase !== "idle") return;
    sfx.play("knock");
    setPhase("knocking");
    setTitle(false);
    later(800, () => {
      sfx.play("door-open");
      setPhase("open");
      void speak({ line: "greeting" });
    });
    later(2100, () => setPhase("enter"));
    later(2700, () => {
      sfx.stopAmbience();
      onEnter?.();
    });
  }, [phase, onEnter]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key.toLowerCase() === "k" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        knock();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [knock]);

  const canKnock = phase === "idle";

  return (
    <main className="fixed inset-0 overflow-hidden bg-night" style={{ cursor: hovering && canKnock ? "pointer" : "default" }}>
      <motion.div
        className="gate-weave absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      >
        <DoorScene
          phase={phase}
          recipient={recipient}
          onKnock={knock}
          onHover={setHovering}
          invite={canKnock && (hovering || nudge)}
        />
      </motion.div>

      <ProjectorVeil />
      <Letterbox open />
      <FilmGrain />

      {/* Quiet until the picture is ready: no countdown, just the lamp coming on. */}
      <AnimatePresence>
        {!ready && (
          <motion.div
            role="status"
            className="fixed inset-x-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-3"
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          >
            <p className="font-type text-[13px] tracking-[0.3em] text-paper/70 uppercase">Lighting the lamp…</p>
            <div className="h-[2px] w-40 overflow-hidden rounded-full bg-paper/15" aria-hidden>
              <div className="h-full bg-lamp/80 transition-[width] duration-300 ease-out" style={{ width: `${Math.max(4, Math.round(progress))}%` }} />
            </div>
            <p className="font-type text-[12px] text-paper/50 tabular-nums">{Math.round(progress)}%</p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="pointer-events-none fixed inset-0 z-[35] bg-black"
        initial={false}
        animate={{ opacity: phase === "enter" ? 1 : 0 }}
        transition={{ duration: 0.55, ease: "easeIn" }}
      />

      <AnimatePresence>
        {title && (
          <motion.div
            key="title"
            className="fixed inset-x-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-3 text-paper"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
            transition={{ duration: 0.7, ease: settle }}
          >
            <span className="font-flourish text-[clamp(20px,2vw,28px)]  text-paper/80">The door of</span>
            <h1 className="font-display text-[clamp(64px,10vw,156px)] leading-[0.85] font-extrabold tracking-[0.01em] uppercase [text-shadow:0_0_40px_rgba(0,0,0,.6)]">
              {recipient.name}
            </h1>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lower third + the one action. */}
      <AnimatePresence>
        {(phase === "idle" || phase === "knocking") && !title && (
          <motion.div
            className="fixed inset-x-0 bottom-0 z-40 flex flex-col items-start justify-between gap-6 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-[4.5vw] pt-28 pb-[calc(max(var(--bar),env(safe-area-inset-bottom))+28px)] sm:flex-row sm:items-end"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            transition={{ duration: 0.5, ease: settle }}
          >
            <div className="max-w-md">
              <p className="font-display text-[clamp(30px,2.8vw,42px)] leading-none font-extrabold tracking-[0.02em] uppercase text-paper">
                {recipient.name}
              </p>
              {recipient.title ? (
                <p className="mt-2 font-type text-[13px] tracking-[0.08em] text-smoke">{recipient.title}</p>
              ) : null}
              <p className="mt-4 max-w-sm font-serif text-[16px] leading-relaxed text-paper/75 ">
                Busy people keep a small door. Knock, make your case aloud, and the Keeper decides if it goes in.
              </p>
            </div>

            <KnockButton onKnock={knock} knocking={phase === "knocking"} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phase === "open" && (
          <motion.p
            key="sub"
            className="fixed inset-x-0 bottom-[calc(var(--bar)+36px)] z-40 px-6 text-center font-type text-[clamp(15px,1.3vw,19px)] text-[#f4e9c8] [text-shadow:0_1px_2px_#000]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, delay: 0.2 }}
          >
            <span className="text-smoke">THE KEEPER:</span> Ah. A visitor. Do come in.
          </motion.p>
        )}
      </AnimatePresence>

      <Link
        href="/"
        aria-label="Wicket home"
        className="fixed top-[calc(var(--bar)+22px)] left-[4.5vw] z-40 text-paper/60 transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lamp"
      >
        <WicketWordmark className="text-[22px]" />
      </Link>
      <div className="fixed top-[calc(var(--bar)+22px)] right-[4.5vw] z-40">
        <SoundToggle />
      </div>
    </main>
  );
}

/** The one thing to do on this screen. Lit like the door, impossible to miss, quiet about it. */
function KnockButton({ onKnock, knocking }: { onKnock: () => void; knocking: boolean }) {
  return (
    <div className="relative flex shrink-0 flex-col items-end gap-2">
      <button
        type="button"
        onClick={onKnock}
        disabled={knocking}
        className="group relative isolate flex items-center gap-4 rounded-[3px] bg-lamp py-4 pr-7 pl-5 text-ink shadow-[0_0_0_1px_rgba(255,214,150,.6),0_10px_40px_-6px_rgba(255,180,92,.55)] transition-[transform,box-shadow,background-color] duration-150 ease-settle hover:bg-[#ffd796] hover:shadow-[0_0_0_1px_rgba(255,214,150,.9),0_14px_56px_-4px_rgba(255,180,92,.75)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lamp active:scale-[0.97] disabled:cursor-default"
      >
        {/* slow breathing halo so the eye finds it */}
        {!knocking && (
          <span
            aria-hidden
            className="absolute -inset-1 -z-10 rounded-[5px] bg-lamp/40 blur-md motion-safe:animate-[knock-breathe_2.4s_ease-in-out_infinite]"
          />
        )}
        <KnuckleIcon className="size-7" knocking={knocking} />
        <span className="text-left">
          <span className="block font-display text-[26px] leading-none font-extrabold tracking-[0.04em] uppercase">
            {knocking ? "Knocking…" : "Knock on the door"}
          </span>
        </span>
      </button>
      <p className="hidden font-type text-[12px] tracking-[0.12em] text-paper/70 sm:block">
        or press <kbd className="rounded-[2px] border border-paper/30 px-1.5 py-0.5 text-paper/80">K</kbd>
      </p>
    </div>
  );
}

function KnuckleIcon({ className, knocking }: { className?: string; knocking: boolean }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={`${className} ${knocking ? "motion-safe:animate-[knock-rap_.3s_ease-out_3]" : ""}`}
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* a fist, knuckles forward */}
      <path d="M9 13.5V11a2 2 0 0 1 4 0v1.5M13 12V9.5a2 2 0 0 1 4 0V12M17 12v-1.5a2 2 0 0 1 4 0V13M21 13a2 2 0 0 1 4 0v4.5c0 4.7-3.6 8.5-8.3 8.5h-.9c-3.2 0-6-1.9-7.2-4.8L7 17.6a2 2 0 0 1 3.5-1.8L12 18" />
      <path d="M3 7.5 5.5 9M3 13h2.5M4.5 2.8 6.6 5.4" strokeWidth="1.6" />
    </svg>
  );
}
