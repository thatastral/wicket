"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useProgress } from "@react-three/drei";
import type { DoorPhase } from "./door-scene";
import { FilmGrain, ProjectorVeil } from "@/components/cinema/film";
import { sfx, speak } from "@/lib/sound";
import { Icon } from "@/components/game/icon";
import { GameButton, IconTile } from "@/components/game/kit";
import { SPRING, Shade, Sheet, StageTabs, Subtitle, TopBar } from "@/components/visitor/hud";
import { KeeperFace } from "@/components/visitor/keeper-face";
import { doorOf } from "@/components/visitor/names";

const DoorScene = dynamic(() => import("./door-scene").then((m) => m.DoorScene), { ssr: false });

type Recipient = { name: string; title?: string | null; mustInclude?: string[] };

export const settle = [0.16, 1, 0.3, 1] as const;

/**
 * Pacing: you can knock as soon as the picture is up.
 * Knock → wicket opens at 0.8s → his greeting reads → push through at 2.1s → office at 2.7s.
 */
export function DoorExperience({ recipient, onEnter }: { recipient: Recipient; onEnter?: () => void }) {
  const { active, progress } = useProgress();
  const ready = !active && progress >= 100;
  const reduce = useReducedMotion();
  // Once the door is lit, quietly fetch the office behind it.
  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => import("../shared").then((m) => m.preloadOffice()), 400);
    return () => window.clearTimeout(id);
  }, [ready]);
  const [phase, setPhase] = useState<DoorPhase>("intro");
  const [hovering, setHovering] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [sheet, setSheet] = useState<"rules" | "keeper" | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (!ready) return;
    sfx.ambience("alley");
    later(0, () => setPhase("idle")); // you can knock the moment the picture is up
    // If nobody knocks for a moment, the light around the wicket breathes to invite them.
    later(4500, () => setNudge(true));
  }, [ready]);

  const knock = useCallback(() => {
    if (phase !== "idle") return;
    setSheet(null);
    sfx.play("knock");
    setPhase("knocking");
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
      if (e.repeat || sheet || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      // Enter and Space belong to whatever is focused; K always knocks.
      const focused = e.target instanceof HTMLElement && e.target.closest("a,button,input,textarea,select,[role=dialog]");
      if (k === "k" || ((e.key === "Enter" || e.key === " ") && !focused)) {
        e.preventDefault();
        knock();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [knock, sheet]);

  const canKnock = phase === "idle";
  const owner = doorOf(recipient.name);
  const showUi = phase === "idle" || phase === "knocking";

  return (
    <main className="fixed inset-0 overflow-hidden bg-night" style={{ cursor: hovering && canKnock ? "pointer" : "default" }}>
      <motion.div
        className="gate-weave absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      >
        <DoorScene phase={phase} recipient={recipient} onKnock={knock} onHover={setHovering} invite={canKnock && (hovering || nudge)} />
      </motion.div>

      <ProjectorVeil />
      <Shade />
      <FilmGrain opacity={0.07} />

      {/* Quiet until the picture is ready: just the lamp coming on. */}
      <AnimatePresence>
        {!ready && phase === "intro" && (
          <motion.div
            role="status"
            className="fixed inset-x-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-4"
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          >
            <p className="title-game-sm text-[24px] text-cream">Lighting the lamp…</p>
            <div className="chunk h-4 w-52 overflow-hidden rounded-full bg-[#0f0c0a] p-[2px]" aria-hidden>
              <div
                className="h-full rounded-full bg-[linear-gradient(180deg,var(--color-jade-hi),var(--color-jade))] transition-[width] duration-300 ease-out"
                style={{ width: `${Math.max(6, Math.round(progress))}%` }}
              />
            </div>
            <p className="font-ui text-[13px] font-semibold text-cream/55 tabular-nums">{Math.round(progress)}%</p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="pointer-events-none fixed inset-0 z-[45] bg-black"
        initial={false}
        animate={{ opacity: phase === "enter" ? 1 : 0 }}
        transition={{ duration: 0.55, ease: "easeIn" }}
      />

      <TopBar />

      <AnimatePresence>
        {showUi && (
          <motion.div key="tabs" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
            <StageTabs
              label="This door"
              tabs={[
                { title: `${owner} door`, art: "door", current: true, tag: { label: "Open", tone: "jade" } },
                { title: "Meet the Keeper", art: "keeper", onClick: () => setSheet("keeper") },
                { title: "Get your own door", art: "desk", href: "/office", tag: { label: "Free", tone: "gold" } },
              ]}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lower third + the one action. */}
      <AnimatePresence>
        {showUi && (
          <motion.div
            className="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-7 px-4 pb-[max(20px,calc(env(safe-area-inset-bottom)+12px))] sm:px-8 sm:pb-10 lg:flex-row lg:items-end lg:justify-between lg:px-12 lg:pb-14"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            transition={SPRING}
          >
            <div className="min-w-0 max-w-[720px]">
              <p className="font-game text-[18px] leading-none text-jade-hi [text-shadow:0_2px_0_#000] sm:text-[20px]">The door of</p>
              <h1 className="title-game mt-2 text-[clamp(50px,6.8vw,104px)] break-words text-[#fffaf0]">{recipient.name}</h1>
              <p className="mt-4 max-w-[460px] font-ui text-[16px] leading-[24px] font-semibold text-cream/80 [text-shadow:0_2px_4px_rgba(0,0,0,.85)] sm:text-[18px] sm:leading-[27px]">
                Plead your case out loud. The Keeper, an AI agent, asks one question, then rules.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-4 sm:flex-row sm:gap-5">
              <GameButton
                tone="jade"
                onClick={knock}
                disabled={phase === "knocking"}
                aria-keyshortcuts="K"
                className="relative w-full min-w-[188px] text-[26px]! sm:w-auto"
              >
                {phase === "idle" && nudge && (
                  <span aria-hidden className="pointer-events-none absolute -inset-1.5 -z-10 rounded-[20px] bg-jade/40 blur-md motion-safe:animate-[knock-breathe_2.4s_ease-in-out_infinite]" />
                )}
                <Icon
                  name="door-ring-handle"
                  className={`size-[1.15em] shrink-0 ${phase === "knocking" ? "motion-safe:animate-[knock-rap_.3s_ease-out_3]" : ""}`}
                />
                {phase === "knocking" ? "Knocking…" : "Knock"}
              </GameButton>
              <GameButton tone="cream" onClick={() => setSheet("rules")} className="w-full min-w-[188px] sm:w-auto">
                House rules
              </GameButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phase === "open" && (
          <motion.div
            key="sub"
            className="fixed inset-x-0 bottom-[max(48px,10vh)] z-40 flex justify-center px-6"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, delay: 0.2 }}
          >
            <Subtitle>Ah. A visitor. Do come in.</Subtitle>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sheet === "rules" && (
          <Sheet title="House rules" onClose={() => setSheet(null)} footer={<KnockFooter onKnock={knock} />}>
            <p>{recipient.name} keeps this door. The Keeper reads every plea against these rules before anything reaches them.</p>
            <ul className="mt-5 grid gap-3">
              <Rule icon="microphone" tone="ember" title="Say it out loud">
                A minute is plenty. You can type it instead.
              </Rule>
              {recipient.mustInclude && recipient.mustInclude.length > 0 && (
                <Rule icon="scroll-unfurled" tone="gold" title="Mention what they ask for">
                  {recipient.mustInclude.map((m, i) => (
                    <span key={m}>
                      {i > 0 && (i === recipient.mustInclude!.length - 1 ? " and " : ", ")}
                      <span className="text-gold">{m}</span>
                    </span>
                  ))}
                  .
                </Rule>
              )}
              <Rule icon="chat-bubble" tone="jade" title="Answer one question">
                The Keeper may ask one thing before he rules.
              </Rule>
              <Rule icon="linked-rings" tone="violet" title="Bring proof">
                A link that backs you up: a site, a repo, a post.
              </Rule>
            </ul>
          </Sheet>
        )}
        {sheet === "keeper" && (
          <Sheet title="Meet the Keeper" onClose={() => setSheet(null)} footer={<KnockFooter onKnock={knock} />}>
            <div className="flex items-start gap-4">
              <KeeperFace className="size-[84px] shrink-0" />
              <p>
                The Keeper is an AI agent who guards this door. He listens to your plea, asks one sharp question, and rules by {recipient.name}&apos;s house rules.
              </p>
            </div>
            <ul className="mt-5 grid gap-3">
              <Rule icon="stopwatch" tone="jade" title="A ruling in seconds">
                You see his decision on this screen, and his reasons by email.
              </Rule>
              <Rule icon="padlock" tone="violet" title="He never opens your links">
                Your proof goes on file for {recipient.name} to check.
              </Rule>
              <Rule icon="checked-shield" tone="gold" title="The same rules for everyone">
                Every plea is read the same way, start to finish.
              </Rule>
            </ul>
          </Sheet>
        )}
      </AnimatePresence>
    </main>
  );
}

function Rule({ icon, tone, title, children }: { icon: Parameters<typeof IconTile>[0]["icon"]; tone: "jade" | "gold" | "violet" | "ember"; title: string; children: React.ReactNode }) {
  return (
    <li className="chunk flex items-center gap-3.5 rounded-[14px] bg-[linear-gradient(180deg,#3a322b,#221c18)] p-3">
      <IconTile icon={icon} tone={tone} className="size-12" />
      <span className="min-w-0">
        <b className="block font-game text-[18px] leading-tight font-normal text-[#fffaf0]">{title}</b>
        <span className="block text-[14px] leading-[20px] text-cream/70">{children}</span>
      </span>
    </li>
  );
}

function KnockFooter({ onKnock }: { onKnock: () => void }) {
  return (
    <GameButton tone="jade" onClick={onKnock} className="w-full">
      <Icon name="door-ring-handle" className="size-[1.15em] shrink-0" />
      Knock
    </GameButton>
  );
}
