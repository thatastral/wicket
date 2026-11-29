"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { WicketWordmark } from "@/components/brand/wicket-mark";
import { Icon, type IconName } from "@/components/game/icon";
import { GameTag, IconTile } from "@/components/game/kit";

const DoorScene = dynamic(() => import("@/components/scenes/door/door-scene").then((m) => m.DoorScene), { ssr: false });

const spring = { type: "spring", stiffness: 300, damping: 30 } as const;
const rise = (delay = 0) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { ...spring, delay } });
const reveal = (delay = 0) => ({
  initial: { y: 22, scale: 0.97 },
  whileInView: { y: 0, scale: 1 },
  viewport: { once: true, amount: 0.1 },
  transition: { ...spring, delay },
});

const STEPS: { n: string; icon: IconName; tone: "jade" | "gold" | "violet"; t: string; b: string }[] = [
  {
    n: "1",
    icon: "door-ring-handle",
    tone: "gold",
    t: "Knock",
    b: "Every busy person gets a small door with their name on it. Visitors knock instead of joining the pile in the inbox.",
  },
  {
    n: "2",
    icon: "microphone",
    tone: "violet",
    t: "Plead your case",
    b: "You say it out loud. The Keeper listens, checks it against the owner's own rules, and asks one pointed question if he needs to.",
  },
  {
    n: "3",
    icon: "stamper",
    tone: "jade",
    t: "Get stamped",
    b: "Good cases are granted and sent on by email and Telegram. Replies come back by email, in one thread.",
  },
];

const FAQ: { q: string; a: string }[] = [
  { q: "What is Wicket?", a: "A small door with your name on it. People knock and say what they want out loud, and only the cases worth your time reach you." },
  { q: "Who is the Keeper?", a: "An AI agent who guards your door. He listens to each visitor, asks one question if he needs to, and rules on the case by your house rules." },
  { q: "How does the Keeper work?", a: "He's an AI agent running on a Fly.io Sprite. He hears with AssemblyAI, thinks with Gemini, keeps his ledger in Supabase and writes through AgentMail." },
  { q: "Do visitors need an account?", a: "No. They open your link, knock, and speak or type their case. They leave an email so your reply can reach them." },
  { q: "What happens to my case?", a: "If it's granted, the owner gets it by email and Telegram and can reply in one thread. If not, it's kept on file, never deleted." },
  { q: "Will my email be shared?", a: "Not right away. Wicket delivers replies for you and keeps both addresses private until you've both written." },
];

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
    <MotionConfig reducedMotion="user">
      <main className="overflow-x-clip bg-[#100c0a] font-ui font-medium text-[#fffaf0]">
        {/* Hero: the door itself */}
        <section className="relative h-[100svh] min-h-[640px] overflow-hidden" style={{ cursor: hover ? "pointer" : "default" }}>
          <div className="absolute inset-0">
            <DoorScene phase="idle" recipient={{ name: "Wicket", title: "Knock to enter" }} onKnock={() => router.push("/w/demo")} onHover={setHover} invite={hover} offsetX={portrait ? 0 : -2.1} />
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#100c0a] via-[#100c0a]/80 to-transparent" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />

          <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-[4.5vw] sm:pt-7">
            <Link href="/" aria-label="Wicket home" className="inline-flex min-h-11 items-center">
              <WicketWordmark className="text-[32px] sm:text-[40px]" />
            </Link>
            <Link href="/office" className="btn-game btn-dark min-h-11! px-4! text-[17px]! sm:min-h-12! sm:text-[19px]!">
              <Icon name="door" className="size-[1.1em] text-gold" />
              Your office
            </Link>
          </header>

          <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.5rem))] sm:px-[4.5vw] sm:pb-[8vh]">
            <motion.div {...rise(0.25)} className="flex flex-wrap items-center gap-2">
              <GameTag tone="dark">Guarded by an AI agent</GameTag>
            </motion.div>
            <motion.h1 {...rise(0.35)} className="title-game mt-4 text-[clamp(48px,6.2vw,100px)] text-cream">
              Don&apos;t get lost <br />
              in the inbox.
            </motion.h1>
            <motion.p {...rise(0.45)} className="mt-5 max-w-[46ch] text-pretty text-[clamp(16px,1.35vw,20px)] leading-relaxed text-cream/80">
              Visitors knock and plead their case out loud. The Keeper, an AI agent, hears them out and only lets the good ones through to you.
            </motion.p>
            <motion.div {...rise(0.55)} className="mt-7 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
              <Link href="/w/demo" className="btn-game btn-jade sm:min-h-[60px]! sm:text-[26px]!">
                <Icon name="door-ring-handle" className="size-[1.15em]" />
                Knock on a demo door
              </Link>
              <Link href="/office" className="btn-game btn-cream sm:min-h-[60px]! sm:text-[26px]!">
                Get a door of your own
              </Link>
            </motion.div>
          </div>
        </section>

        {/* How it works: three inventory slots */}
        <section className="relative mx-auto max-w-[1200px] px-4 py-20 sm:px-[4.5vw] sm:py-28">
          <p className="font-game text-[18px] text-jade-hi">How the door works</p>
          <h2 className="title-game mt-2 max-w-[18ch] text-[clamp(38px,5vw,68px)] text-cream">Get through the wicket.</h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <motion.li key={s.n} {...reveal(i * 0.08)} className="panel-game relative flex h-full flex-col p-6 pt-7">
                <span className="absolute -top-3.5 -left-2 grid size-9 place-items-center rounded-[10px] border-[3px] border-line bg-[linear-gradient(180deg,#ffe48a,var(--color-gold))] font-game text-[18px] text-[#3a2405] shadow-[0_3px_0_rgba(0,0,0,.55)]">
                  {s.n}
                </span>
                <div className="grid size-[84px] place-items-center rounded-[18px] border-[3px] border-line bg-[#0f0c0a] shadow-[inset_0_3px_0_rgba(0,0,0,.6)]">
                  <IconTile icon={s.icon} tone={s.tone} className="size-[64px]" />
                </div>
                <h3 className="title-game-sm mt-5 text-[28px] text-cream">{s.t}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-cream/75">{s.b}</p>
              </motion.li>
            ))}
          </ol>
        </section>

        {/* The Keeper: the AI agent behind the door */}
        <section className="relative overflow-hidden border-y-[3px] border-line bg-[linear-gradient(180deg,#2a211b,#1c1714)]">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_45%_70%_at_75%_50%,rgba(255,190,110,.12),transparent_70%)]" />
          <div className="relative mx-auto grid max-w-[1200px] items-center gap-14 px-4 py-20 sm:px-[4.5vw] sm:py-28 lg:grid-cols-[1.1fr_1fr]">
            <div className="min-w-0">
              <p className="font-game text-[18px] text-jade-hi">Meet the Keeper</p>
              <h2 className="title-game mt-2 text-[clamp(38px,5vw,68px)] text-cream">An AI agent keeps your door.</h2>
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-cream/80">
                The Keeper is an AI agent who works every case himself. He listens to the visitor, asks one question if he needs to, rules on it by your rules, and writes to you when it&apos;s worth your time.
              </p>
              <ul className="mt-8 grid gap-3">
                {(
                  [
                    ["scroll-unfurled", "gold", "Your rules, not his", "He judges every case by the house rules you set, not his own taste."],
                    ["padlock", "violet", "Hands off your links", "He never opens the links visitors send. You decide what to click."],
                    ["stamper", "jade", "A reading, not a promise", "He promises visitors a fair reading, never a reply. That part is yours."],
                  ] as [IconName, "gold" | "violet" | "jade", string, string][]
                ).map(([icon, tone, t, b], i) => (
                  <motion.li key={t} {...reveal(i * 0.06)} className="flex items-start gap-3 rounded-[16px] border-[3px] border-line bg-[linear-gradient(180deg,#3a2f27,#241c17)] p-3.5 shadow-[inset_0_2px_0_rgba(255,255,255,.08),0_5px_0_rgba(0,0,0,.55)]">
                    <IconTile icon={icon} tone={tone} className="size-12" />
                    <div className="min-w-0">
                      <p className="font-game text-[18px] leading-tight text-cream">{t}</p>
                      <p className="mt-1 text-[14px] leading-snug text-cream/70">{b}</p>
                    </div>
                  </motion.li>
                ))}
              </ul>
            </div>

            <motion.figure {...reveal(0.1)} className="relative mx-auto w-full max-w-[420px]">
              <div aria-hidden className="rays-game pointer-events-none absolute top-1/2 left-1/2 -z-0 size-[900px] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-70" />
              <div className="relative rounded-[26px] border-[3px] border-line bg-[linear-gradient(180deg,#ffe48a,#d9a43a_55%,#b3761b)] p-[7px] shadow-[0_8px_0_rgba(0,0,0,.6)]">
                <div className="relative overflow-hidden rounded-[19px] border-[3px] border-line bg-[#1c1714]">
                  <Image
                    src="/assets/keeper.png"
                    alt="The Keeper: a silhouette in a bowler hat at his desk, eyes glinting under the lamp"
                    width={960}
                    height={640}
                    sizes="(min-width: 1024px) 420px, 92vw"
                    className="aspect-[4/5] h-auto w-full object-cover object-[50%_35%]"
                  />
                  <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 to-transparent" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-5 pb-7 text-center">
                    <p className="title-game-sm text-[26px] text-cream">&ldquo;State your business, slowly.&rdquo;</p>
                  </figcaption>
                </div>
              </div>
              <span className="absolute -bottom-4 left-1/2 -translate-x-1/2">
                <span className="inline-flex h-9 items-center rounded-[11px] border-[3px] border-line bg-[linear-gradient(180deg,var(--color-jade-hi),var(--color-jade))] px-4 font-game text-[18px] whitespace-nowrap text-jade-ink shadow-[inset_0_2px_0_rgba(255,255,255,.5),0_4px_0_rgba(0,0,0,.6)]">
                  The Keeper
                </span>
              </span>
            </motion.figure>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-[900px] px-4 pt-20 sm:px-[4.5vw] sm:pt-28">
          <p className="font-game text-[18px] text-jade-hi">Questions</p>
          <h2 className="title-game mt-2 text-[clamp(36px,4.5vw,60px)] text-cream">Before you knock.</h2>
          <div className="mt-10 grid gap-4">
            {FAQ.map((f) => (
              <details key={f.q} className="panel-game group overflow-hidden">
                <summary className="flex min-h-[60px] cursor-pointer list-none items-center gap-3 px-5 py-3 font-game text-[19px] text-cream sm:text-[21px] [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">{f.q}</span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border-[3px] border-line bg-[linear-gradient(180deg,#3a322b,#221c18)] text-gold transition-transform duration-200 group-open:rotate-90">
                    <Icon name="ui-arrow-right" className="size-4" />
                  </span>
                </summary>
                <p className="px-5 pb-5 text-[16px] leading-relaxed text-cream/75">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing call */}
        <section className="mx-auto max-w-[1200px] px-4 py-20 sm:px-[4.5vw]">
          <motion.div {...reveal()} className="panel-game relative flex flex-col items-start gap-6 overflow-hidden p-6 sm:flex-row sm:items-center sm:justify-between sm:p-9">
            <div className="min-w-0">
              <h2 className="title-game text-[clamp(32px,4vw,52px)] text-cream">Get a door of your own.</h2>
              <p className="mt-3 max-w-lg text-[16px] leading-relaxed text-cream/75">Tell the Keeper who gets in, connect email and Telegram, and share your link. Setup takes a few minutes.</p>
            </div>
            <Link href="/office" className="btn-game btn-jade w-full shrink-0 sm:w-auto">
              <Icon name="door" className="size-[1.15em]" />
              Open your office
            </Link>
          </motion.div>
        </section>

        <footer className="mx-auto flex max-w-[1200px] flex-col items-start gap-4 border-t-[3px] border-line px-4 pt-10 pb-[max(3rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-[4.5vw]">
          <WicketWordmark className="text-[28px]" />
          <p className="font-game text-[16px] text-cream/70">Built for Fly.io Hacksgiving 2026</p>
        </footer>
      </main>
    </MotionConfig>
  );
}
