"use client";
import Image from "next/image";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { FilmGrain, ProjectorVeil } from "@/components/cinema/film";
import { WicketWordmark } from "@/components/brand/wicket-mark";
import { Paper } from "@/components/visitor/paper";

const DoorScene = dynamic(() => import("@/components/scenes/door/door-scene").then((m) => m.DoorScene), { ssr: false });

const settle = [0.16, 1, 0.3, 1] as const;

export function Landing() {
  const router = useRouter();
  const [hover, setHover] = useState(false);
  // On a tall screen the door sits in the middle; on a wide one it steps aside for the headline.
  const [portrait, setPortrait] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-aspect-ratio: 1/1)");
    const on = () => setPortrait(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return (
    <main className="bg-night text-paper">
      {/* Hero: the door itself */}
      <section className="relative h-[100svh] min-h-[620px] overflow-hidden" style={{ cursor: hover ? "pointer" : "default" }}>
        <div className="gate-weave absolute inset-0">
          <DoorScene phase="idle" recipient={{ name: "Wicket", title: "Knock to enter" }} onKnock={() => router.push("/w/demo")} onHover={setHover} invite={hover} offsetX={portrait ? 0 : -2.1} />
        </div>
        <ProjectorVeil />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-night via-night/70 to-transparent" />

        <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-[4.5vw] pt-7">
          <WicketWordmark className="text-[24px] text-paper/85" />
          <Link href="/office" className="inline-flex min-h-11 items-center px-1 font-display text-[17px] font-semibold tracking-[0.08em] text-paper/70 uppercase transition-colors hover:text-paper">
            Your office
          </Link>
        </header>

        <div className="absolute inset-x-0 bottom-0 z-10 px-[4.5vw] pb-[9vh]">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: settle, delay: 0.3 }}
            className="font-flourish text-[clamp(18px,1.6vw,24px)] text-paper/75 "
          >
            A peculiar little way to get someone&apos;s attention.
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: settle, delay: 0.45 }}
            className="mt-2 max-w-[14ch] font-display text-[clamp(56px,8.4vw,132px)] leading-[0.86] font-extrabold tracking-[0.005em] uppercase"
          >
            Don&apos;t get lost in the inbox.
          </motion.h1>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: settle, delay: 0.65 }}
            className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4"
          >
            <Link
              href="/w/demo"
              className="relative isolate rounded-[3px] bg-lamp px-6 py-4 font-display text-[24px] leading-none font-extrabold tracking-[0.04em] text-ink uppercase shadow-[0_10px_40px_-6px_rgba(255,180,92,.6)] transition-[transform,background-color] duration-150 hover:bg-[#ffd796] active:scale-[0.97]"
            >
              <span aria-hidden className="absolute -inset-1 -z-10 rounded-[5px] bg-lamp/40 blur-md motion-safe:animate-[knock-breathe_2.4s_ease-in-out_infinite]" />
              Knock on a demo door
            </Link>
            <Link href="/office" className="font-display text-[22px] font-extrabold tracking-[0.04em] text-paper uppercase underline decoration-paper/30 underline-offset-[6px] hover:decoration-paper">
              Get a door of your own
            </Link>
          </motion.div>
        </div>
      </section>

      {/* How it works: three reels */}
      <section className="relative mx-auto max-w-[1200px] px-[4.5vw] py-28">
        <p className="font-flourish text-[18px] text-paper/75 ">How the door works</p>
        <h2 className="mt-3 max-w-[18ch] font-display text-[clamp(40px,5vw,72px)] leading-[0.9] font-extrabold uppercase">Get through the wicket.</h2>
        <div className="mt-14 grid gap-8 md:grid-cols-3">
          {[
            {
              n: "I",
              t: "Knock",
              b: "Every busy person gets a small door with their name on it. Visitors knock instead of joining the pile in the inbox.",
            },
            {
              n: "II",
              t: "Plead your case",
              b: "You say it out loud. The Keeper listens, checks it against the owner's own rules, and asks one pointed question if he needs to.",
            },
            {
              n: "III",
              t: "Get stamped",
              b: "Good cases are stamped and sent on by email, Telegram and a phone buzz. Replies come back by email, in one thread.",
            },
          ].map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, ease: settle, delay: i * 0.08 }}
            >
              <Paper className="h-full px-7 pt-6 pb-7" tilt={[-0.8, 0.5, -0.3][i]}>
                <p className="font-flourish text-[44px] leading-none text-oxblood ">{s.n}</p>
                <h3 className="mt-3 font-display text-[30px] leading-none font-extrabold uppercase">{s.t}</h3>
                <p className="mt-3 font-serif text-[16px] leading-relaxed text-ink/80">{s.b}</p>
              </Paper>
            </motion.div>
          ))}
        </div>
      </section>

      {/* The Keeper */}
      <section className="relative overflow-hidden border-y border-paper/10 bg-[#070a08]">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_40%_70%_at_75%_50%,rgba(143,211,180,.16),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-[4.5vw] py-28 md:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="font-flourish text-[18px] text-paper/75 ">Meet the Keeper</p>
            <h2 className="mt-3 font-display text-[clamp(40px,5vw,72px)] leading-[0.9] font-extrabold uppercase">Fussy. Theatrical. Fair.</h2>
            <p className="mt-6 max-w-xl font-serif text-[18px] leading-relaxed text-paper/75">
              The Keeper is an agent living on a Fly.io Sprite. He hears you through AssemblyAI, thinks with Gemini, keeps his ledger in Supabase and writes letters through AgentMail. None of those keys live on his Sprite: every call goes through Sprites connectors. His voice was recorded once, so every line he speaks is his own.
            </p>
            <p className="mt-5 max-w-xl font-serif text-[18px] leading-relaxed text-paper/75">
              He judges by the owner&apos;s rules, not his own. He never opens your links. And he never promises a reply, only a reading.
            </p>
          </div>
          <figure className="relative">
            <Image
              src="/assets/keeper.png"
              alt="The Keeper: a silhouette in a bowler hat at his desk, spectacles glinting under the lamp"
              width={960}
              height={640}
              sizes="(min-width: 768px) 55vw, 92vw"
              className="h-auto w-full md:origin-left md:scale-[1.1]"
            />
            <figcaption className="-mt-6 text-center font-type text-[13px] tracking-[0.22em] text-paper/55 uppercase">
              State your business, slowly. · The Keeper
            </figcaption>
          </figure>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-[4.5vw] py-12">
        <WicketWordmark className="text-[22px] text-paper/70" />
        <p className="font-type text-[13px] tracking-[0.12em] text-paper/65">Built for Fly.io Hacksgiving 2026</p>
      </footer>
      <FilmGrain opacity={0.06} />
    </main>
  );
}
