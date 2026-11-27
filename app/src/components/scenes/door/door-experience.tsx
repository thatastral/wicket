"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useProgress } from "@react-three/drei";
import type { DoorPhase } from "./door-scene";
import { FilmGrain, Letterbox, ProjectorVeil } from "@/components/cinema/film";
import { Leader } from "@/components/cinema/leader";
import { WicketMark } from "@/components/brand/wicket-mark";

const DoorScene = dynamic(() => import("./door-scene").then((m) => m.DoorScene), { ssr: false });

type Recipient = { name: string; title?: string | null };

const settle = [0.16, 1, 0.3, 1] as const;

export function DoorExperience({ recipient, onEnter }: { recipient: Recipient; onEnter?: () => void }) {
  const { progress, active } = useProgress();
  const [rolling, setRolling] = useState(false); // leader finished
  const [phase, setPhase] = useState<DoorPhase>("intro");
  const [card, setCard] = useState<0 | 1 | 2>(0); // opening title cards
  const [hovering, setHovering] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const startReel = useCallback(() => {
    setRolling(true);
    later(400, () => setCard(1));
    later(3200, () => setCard(2));
    later(5600, () => setCard(0));
    later(6700, () => setPhase("idle"));
  }, []);

  const knock = useCallback(() => {
    if (phase !== "idle") return;
    setPhase("knocking");
    later(1500, () => setPhase("open"));
    later(4300, () => setPhase("enter"));
    later(6200, () => onEnter?.());
  }, [phase, onEnter]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" || e.key === "Enter") knock();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [knock]);

  const showUI = phase === "idle" || phase === "knocking";

  return (
    <main className="fixed inset-0 overflow-hidden bg-night" style={{ cursor: hovering && phase === "idle" ? "pointer" : "default" }}>
      <div className="gate-weave absolute inset-0">
        <DoorScene phase={phase} recipient={recipient} onKnock={knock} onHover={setHovering} />
      </div>

      <ProjectorVeil />
      <Letterbox open={rolling} />
      <FilmGrain />

      {/* fade to black on entering */}
      <motion.div
        className="pointer-events-none fixed inset-0 z-[35] bg-black"
        initial={false}
        animate={{ opacity: phase === "enter" ? 1 : 0 }}
        transition={{ duration: 1.6, delay: phase === "enter" ? 0.9 : 0, ease: "easeIn" }}
      />

      {/* Opening title cards, centred like 1940s credits */}
      <AnimatePresence mode="wait">
        {card === 1 && (
          <motion.p
            key="presents"
            className="fixed inset-x-0 top-1/2 z-40 -translate-y-1/2 text-center font-type text-[13px] tracking-[0.42em] text-paper/80 uppercase"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1 }}
          >
            A Wicket picture
          </motion.p>
        )}
        {card === 2 && (
          <motion.div
            key="title"
            className="fixed inset-x-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-5 text-paper"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.9 } }}
            transition={{ duration: 1.6, ease: settle }}
          >
            <span className="font-type text-[13px] tracking-[0.42em] uppercase text-paper/70">The door of</span>
            <h1 className="font-display text-[clamp(64px,11vw,168px)] leading-[0.82] tracking-[0.02em] uppercase [text-shadow:0_0_40px_rgba(0,0,0,.6)]">
              {recipient.name}
            </h1>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lower third and the one action. Sits inside the letterbox, like a subtitle. */}
      <AnimatePresence>
        {showUI && (
          <motion.div
            className="fixed inset-x-0 bottom-0 z-40 flex items-end justify-between gap-8 px-[4.5vw] pb-[max(calc((100vh-100vw/2.39)/2+28px),28px)]"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.4 } }}
            transition={{ duration: 1.2, ease: settle }}
          >
            <div className="max-w-md">
              <p className="font-display text-[clamp(28px,2.8vw,42px)] leading-none tracking-[0.04em] uppercase text-paper">
                {recipient.name}
              </p>
              {recipient.title ? (
                <p className="mt-2 font-type text-[13px] tracking-[0.12em] text-smoke">{recipient.title}</p>
              ) : null}
              <p className="mt-5 max-w-sm font-serif text-[17px] leading-snug text-paper/80 italic">
                Busy people keep a small door. Knock, make your case aloud, and the Keeper decides if it goes in.
              </p>
            </div>

            <button
              type="button"
              onClick={knock}
              disabled={phase !== "idle"}
              className="group relative flex shrink-0 items-center gap-4 rounded-[2px] border border-brass/60 bg-black/40 py-3 pr-6 pl-4 text-left backdrop-blur-[2px] transition-[border-color,background-color,transform] duration-200 ease-settle hover:border-lamp hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lamp active:scale-[0.98] disabled:opacity-60"
            >
              <span className="grid size-10 place-items-center rounded-full border border-brass/50 text-lamp transition-colors group-hover:border-lamp">
                <WicketMark className="h-6 w-auto" />
              </span>
              <span>
                <span className="block font-display text-[26px] leading-none tracking-[0.08em] uppercase text-lamp">
                  {phase === "knocking" ? "Knocking…" : "Knock"}
                </span>
                <span className="mt-1 block font-type text-[11px] tracking-[0.2em] text-smoke uppercase">
                  or press K
                </span>
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtitles: the Keeper speaks before you see him */}
      <AnimatePresence>
        {(phase === "open" || phase === "enter") && (
          <motion.p
            key="sub"
            className="fixed inset-x-0 bottom-[max(calc((100vh-100vw/2.39)/2+36px),36px)] z-40 text-center font-type text-[clamp(15px,1.3vw,19px)] text-[#f4e9c8] [text-shadow:0_1px_2px_#000]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, delay: 0.6 }}
          >
            <span className="text-smoke">THE KEEPER:</span> Ah. A visitor. Do come in. Mind the umbrella stand.
          </motion.p>
        )}
      </AnimatePresence>

      {/* corner mark, like a studio bug */}
      <div className="pointer-events-none fixed top-[max(calc((100vh-100vw/2.39)/2+22px),22px)] left-[4.5vw] z-40 flex items-center gap-2 text-paper/55">
        <WicketMark className="h-5 w-auto" glow={false} />
        <span className="font-display text-[15px] tracking-[0.18em] uppercase">Wicket</span>
      </div>

      <AnimatePresence>
        {!rolling && <Leader progress={progress} ready={!active && progress >= 100} onDone={startReel} />}
      </AnimatePresence>
    </main>
  );
}
