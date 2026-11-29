"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DoorExperience } from "@/components/scenes/door/door-experience";
import type { KeeperMood, OfficeShot } from "@/components/scenes/office/office-scene";
import { FilmGrain, ProjectorVeil } from "@/components/cinema/film";
import { SoundToggle } from "@/components/cinema/sound-toggle";
import { WicketWordmark } from "@/components/brand/wicket-mark";
import { Paper, PaperArea, PaperButton, PaperField, PaperHeading, StampMark } from "./paper";
import { LiveWords, RecorderBar } from "./recorder";
import { useRecorder } from "@/lib/client/use-recorder";
import { demoGate, GateError, liveGate, type Session, type VisitorCase } from "@/lib/client/gate";
import { KEEPER_LINES, type KeeperLineKey } from "@/lib/keeper-lines";
import { sfx, speak, hush, preloadVoices } from "@/lib/sound";
import { KeeperThinking } from "./keeper-thinking";

const OfficeScene = dynamic(() => import("@/components/scenes/office/office-scene").then((m) => m.OfficeScene), { ssr: false });

type Stage =
  | "door"
  | "arrive"
  | "slip"
  | "speak"
  | "sending"
  | "reading"
  | "challenge"
  | "deliberating"
  | "verdict"
  | "needs_text";

type Recipient = { slug: string; name: string; title?: string | null; mustInclude?: string[] };

const BAR = "7vh";

export function VisitorJourney({ recipient, skipDoor = false }: { recipient: Recipient; skipDoor?: boolean }) {
  const demo = recipient.slug === "demo";
  const gate = useMemo(() => (demo ? demoGate(recipient.name) : liveGate(recipient.slug)), [demo, recipient]);
  const [stage, setStage] = useState<Stage>(skipDoor ? "arrive" : "door");
  const [line, setLine] = useState<{ text: string; key: number } | null>(null);
  const [visitor, setVisitor] = useState({ name: "", email: "" });
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [kase, setKase] = useState<VisitorCase | null>(null);
  const [slam, setSlam] = useState(0);
  const [settled, setSettled] = useState<"pleased" | "sorry" | null>(null);
  const rec = useRecorder();
  const readingSince = useRef(0);
  const [since, setSince] = useState(0);
  const [proof, setProof] = useState("");
  const patienceSaid = useRef(false);
  const kb = useKeyboardInset();

  // The Keeper speaks one of his recorded lines; the subtitle appears the moment his voice does.
  // `text` lets a case-specific subtitle (his actual question) ride on a recorded line.
  const say = useCallback((key: KeeperLineKey, text?: string) => {
    const t = text ?? KEEPER_LINES[key];
    speak({ line: key }, () => setLine({ text: t, key: Date.now() }));
  }, []);
  const mark = () => {
    readingSince.current = performance.now();
    setSince(Date.now());
  };

  // Every recorded line is loaded once, up front, so none of them lags.
  useEffect(() => {
    preloadVoices([...Object.keys(KEEPER_LINES), "demo-challenge-brief", "demo-challenge-ten", "demo-surfaced", "demo-declined"]);
  }, []);

  // Soft jazz while he reads; silence again when he speaks his ruling or asks his question.
  useEffect(() => {
    sfx.music(stage === "reading" || stage === "deliberating" || stage === "sending");
    return () => sfx.music(false);
  }, [stage]);

  // Arrival: the room settles, then he asks for your details.
  useEffect(() => {
    if (stage !== "arrive") return;
    sfx.ambience("office");
    sfx.play("lamp-click");
    const t = setTimeout(() => {
      say("sit");
      setStage("slip");
    }, 1100);
    return () => clearTimeout(t);
  }, [stage, say]);

  // Poll the case while the Keeper works.
  useEffect(() => {
    if (!session || !["reading", "deliberating"].includes(stage)) return;
    let alive = true;
    const tick = async () => {
      try {
        const c = await gate.poll(session);
        if (!alive) return;
        setKase(c);
        if (c.status === "challenge" && c.challengeQuestion) {
          rec.reset();
          setWriting(false);
          setDraft("");
          setStage("challenge");
          sfx.play("bell");
          const q = c.challengeQuestion;
          speak(
            demo ? { file: q.startsWith("That is rather brief") ? "demo-challenge-brief" : "demo-challenge-ten" } : { line: "question" },
            () => setLine({ text: q, key: Date.now() }),
          );
          return;
        }
        if (c.status === "needs_text") {
          setStage("needs_text");
          say("typeInstead");
          return;
        }
        if (c.final) {
          setStage("verdict");
          hush();
          setSlam((n) => n + 1);
          setTimeout(() => sfx.play("stamp"), 680);
          setTimeout(() => {
            sfx.play("drawer");
            setSettled(c.status === "surfaced" ? "pleased" : "sorry");
            const key = c.status === "surfaced" ? "surfacedSeal" : c.status === "held" ? "held" : "declinedSeal";
            const text = c.keeperLine ?? KEEPER_LINES[key];
            speak(demo ? { file: c.status === "surfaced" ? "demo-surfaced" : "demo-declined" } : { line: key }, () =>
              setLine({ text, key: Date.now() }),
            );
          }, 1100);
          return;
        }
        // One gentle word if it's taking a while. Once per case, never on a loop.
        if (!patienceSaid.current && performance.now() - readingSince.current > 15000) {
          patienceSaid.current = true;
          say("patience");
        }
      } catch (err) {
        // A slip that no longer matches (or a case that's gone) won't fix itself: stop and say so.
        if (err instanceof GateError && (err.status === 403 || err.status === 404)) {
          setError(err.message);
          return;
        }
        // Otherwise a network blip: keep polling quietly.
      }
      // After a long wait, poll gently and tell the visitor their case is safe.
      const waited = performance.now() - readingSince.current;
      if (waited > 6 * 60_000) setError("The Keeper is taking longer than usual. Your case is filed; if it passes, you'll hear by email.");
      if (alive) setTimeout(tick, waited > 6 * 60_000 ? 5000 : 900);
    };
    const t = setTimeout(tick, 600);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [session, stage, gate, say, rec, demo]);

  const submitCase = async () => {
    setError(null);
    const audio = !writing && rec.blob ? rec.blob : undefined;
    const text = writing ? draft.trim() : undefined;
    if (!audio && (!text || text.length < 20)) {
      setError("Give the Keeper a little more: who you are, what you want, and why them.");
      return;
    }
    setStage("sending");
    sfx.play("paper");
    try {
      const r = await gate.submit({ name: visitor.name, email: visitor.email, audio, text, heard: rec.heard });
      setSession(r.session);
      setKase(r.case);
      mark();
      patienceSaid.current = false;
      setStage("reading");
      say("reading");
      sfx.play("typewriter");
    } catch (e) {
      setStage("speak");
      setError(e instanceof GateError ? e.message : "The case didn't reach the desk. Try again.");
    }
  };

  const submitAnswer = async () => {
    if (!session) return;
    setError(null);
    const audio = !writing && rec.blob ? rec.blob : undefined;
    const text = writing ? draft.trim() : undefined;
    if (!audio && (!text || text.length < 2)) {
      setError("Answer the Keeper's question, aloud or in writing.");
      return;
    }
    const link = proof.trim().startsWith("http") ? proof.trim() : proof.trim() ? `https://${proof.trim()}` : "";
    if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}/.test(link)) {
      setError("Add a link that backs up your case. It's required.");
      return;
    }
    sfx.play("paper");
    try {
      const c = await gate.answer(session, { audio, text, heard: rec.heard, proof: link });
      setKase(c);
      mark();
      setStage("deliberating");
      say("filed");
    } catch (e) {
      setError(e instanceof GateError ? e.message : "The answer didn't reach the desk. Try again.");
    }
  };

  const submitWritten = async () => {
    if (!session) return;
    if (draft.trim().length < 2) return setError("Write down what you said. A sentence or two will do.");
    try {
      const c = await gate.writeInstead(session, draft.trim());
      setKase(c);
      mark();
      setStage(c.status === "deliberating" ? "deliberating" : "reading");
      say("reading");
    } catch (e) {
      setError(e instanceof GateError ? e.message : "That didn't reach the desk. Try again.");
    }
  };

  if (stage === "door") {
    return <DoorExperience recipient={recipient} onEnter={() => setStage("arrive")} />;
  }

  const mood: KeeperMood =
    stage === "verdict"
      ? settled ?? "stamping"
      : stage === "speak"
        ? rec.state === "recording"
          ? "listening"
          : "idle"
        : stage === "challenge"
          ? "asking"
          : stage === "reading" || stage === "deliberating" || stage === "sending"
            ? "reading"
            : "idle";
  const shot: OfficeShot =
    stage === "arrive" ? "seat" : stage === "challenge" ? "challenge" : stage === "verdict" && !settled ? "desk" : stage === "speak" ? "lean" : "seat";

  return (
    <main className="fixed inset-0 overflow-hidden bg-night">
      <motion.div className="gate-weave absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.1 }}>
        <OfficeScene mood={mood} shot={shot} slam={slam} />
      </motion.div>
      <ProjectorVeil />
      <FilmGrain opacity={0.09} />
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-30 bg-black" style={{ height: BAR }} />
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-black" style={{ height: BAR }} />

      {/* top bar inside the letterbox */}
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[4vw]" style={{ height: BAR }}>
        <Link href="/" className="text-paper/60 transition-colors hover:text-paper" aria-label="Wicket home">
          <WicketWordmark className="text-[20px]" />
        </Link>
        <div className="flex items-center gap-5">
          <p className="hidden font-type text-[12px] tracking-[0.14em] text-paper/65 uppercase sm:block">The office of {recipient.name}</p>
          <SoundToggle />
        </div>
      </header>

      {/* The paper slid across the desk */}
      <div
        className="fixed inset-x-0 z-40 flex flex-col items-center gap-4 px-4"
        style={{ bottom: `calc(max(${BAR}, env(safe-area-inset-bottom)) + 18px + ${kb}px)`, ["--kb" as string]: `${kb}px` }}
      >
        {(stage === "reading" || stage === "deliberating" || stage === "sending") && (
          <KeeperThinking status={kase?.status ?? "received"} stage={stage} since={since} />
        )}
        {/* The Keeper's subtitle sits above the paper, never on it */}
        <div className={`pointer-events-none min-h-[44px] w-full justify-center ${stage === "challenge" ? "hidden" : "flex"}`} aria-live="polite">
          <AnimatePresence mode="wait">
            {line && (
              <motion.p
                key={line.key}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.2 }}
                className="max-w-[min(760px,92vw)] text-center font-type text-[clamp(16px,1.3vw,19px)] leading-snug text-[#f6ecd0] [text-shadow:0_1px_2px_#000,0_0_14px_rgba(0,0,0,.95),0_0_28px_rgba(0,0,0,.8)]"
              >
                <span className="text-lamp/90">The Keeper:</span> <TypeOn text={line.text} />
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence mode="wait">
          {stage === "slip" && (
            <Paper id="slip" className="max-h-[calc(100dvh-14vh-96px-var(--kb,0px))] w-full max-w-[560px] overflow-y-auto overscroll-contain px-6 pt-6 pb-5 sm:px-8 sm:pt-7 sm:pb-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const name = String(f.get("name") ?? "").trim();
                  const email = String(f.get("email") ?? "").trim();
                  if (!name) return setError("The Keeper needs a name for the ledger.");
                  if (!/^\S+@\S+\.\S+$/.test(email)) return setError("That email won't reach you. Check it and try again.");
                  setError(null);
                  setVisitor({ name, email });
                  sfx.play("pen");
                  setStage("speak");
                  say("listen");
                }}
              >
                <PaperHeading kicker="Form W-1 · Visitor's slip">Sign the ledger</PaperHeading>
                <div className="grid gap-5 sm:grid-cols-2">
                  <PaperField id="name" name="name" label="Your name" autoComplete="name" required defaultValue={visitor.name} />
                  <PaperField
                    id="email"
                    name="email"
                    type="email"
                    label="Where replies go"
                    autoComplete="email"
                    required
                    defaultValue={visitor.email}
                    hint="Only used to send you a reply."
                  />
                </div>
                <FormError error={error} />
                <div className="mt-6 flex items-center justify-between gap-4">
                  <p className="max-w-[240px] font-serif text-[13px] leading-snug text-ink/70 ">
                    Next, you&apos;ll say your case out loud. A minute is plenty.
                  </p>
                  <PaperButton type="submit">Take a seat</PaperButton>
                </div>
              </form>
            </Paper>
          )}

          {(stage === "speak" || stage === "sending") && (
            <Paper id="speak" ruled className="max-h-[calc(100dvh-14vh-96px-var(--kb,0px))] w-full max-w-[640px] overflow-y-auto overscroll-contain pt-5 pr-5 pb-5 pl-12 sm:pt-6 sm:pr-8 sm:pb-6 sm:pl-16">
              <PaperHeading kicker={`Case for ${recipient.name}`}>Make your case</PaperHeading>
              {writing ? (
                <PaperArea
                  autoFocus
                  rows={4}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Who you are, what you want, and why them."
                  maxLength={5000}
                  aria-label="Your case, written"
                />
              ) : (
                <LiveWords
                  heard={rec.heard}
                  interim={rec.interim}
                  placeholder={
                    rec.state === "denied"
                      ? "The Keeper can't hear you. Allow the microphone in your browser, or write it down instead."
                      : rec.state === "unsupported"
                        ? "This browser won't record. Write your case down instead."
                        : rec.state === "recording"
                          ? "Listening…"
                          : rec.state === "done"
                            ? "Recorded. The Keeper will transcribe it properly."
                            : "Who you are, what you want, and why them."
                  }
                />
              )}
              {recipient.mustInclude && recipient.mustInclude.length > 0 && !writing && rec.state === "idle" && (
                <p className="mt-1 font-serif text-[13px] text-ink/70 ">
                  {recipient.name} asks that you mention: {recipient.mustInclude.join("; ")}.
                </p>
              )}
              <FormError error={error} />
              <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-ink/15 pt-4">
                {writing ? (
                  <button type="button" onClick={() => setWriting(false)} className="inline-flex min-h-11 items-center font-type text-[13px] text-ink/70 underline decoration-ink/30 underline-offset-4 hover:text-ink">
                    Speak it instead
                  </button>
                ) : (
                  <RecorderBar rec={rec} onWrite={() => (rec.stop(), setWriting(true))} />
                )}
                {(writing || rec.state === "done") && (
                  <PaperButton onClick={submitCase} disabled={stage === "sending"}>
                    {stage === "sending" ? "Handing over…" : "Hand it over"}
                  </PaperButton>
                )}
              </div>
            </Paper>
          )}

          {(stage === "reading" || stage === "deliberating") && (
            <Paper id="reading" className="w-full max-w-[600px] px-7 py-5" tilt={0.4}>
              {stage === "reading" ? (
                <>
                  <PaperHeading kicker="Filed · the Keeper is reading">What you said</PaperHeading>
                  <Transcript text={kase?.transcript} pending="Transcribing your words, exactly as you said them…" />
                  <p className="mt-3 font-serif text-[13px] text-ink/65">You can close this page. Your case is on file and the answer will reach you by email.</p>
                </>
              ) : (
                <>
                  <PaperHeading kicker="Filed · you can leave now">Your case is filed</PaperHeading>
                  {kase?.challengeQuestion && <p className="mb-1 font-type text-[12px] tracking-[0.1em] text-ink/60 uppercase">Your answer to: {kase.challengeQuestion}</p>}
                  <Transcript text={kase?.challengeAnswer} pending="Transcribing your answer, exactly as you said it…" />
                  <p className="mt-3 font-serif text-[14px] leading-snug text-ink/80">
                    You can leave now. Whatever the Keeper decides, his answer and his reasons will reach you at{" "}
                    <span className="font-type">{visitor.email || "your email"}</span>.
                  </p>
                </>
              )}
            </Paper>
          )}

          {stage === "challenge" && kase?.challengeQuestion && (
            <Paper id="challenge" ruled className="max-h-[calc(100dvh-14vh-96px-var(--kb,0px))] w-full max-w-[640px] overflow-y-auto overscroll-contain pt-5 pr-5 pb-5 pl-12 sm:pt-6 sm:pr-8 sm:pb-6 sm:pl-16" tilt={-0.3}>
              <p className="font-flourish text-[16px] leading-tight text-oxblood ">One question from the Keeper</p>
              <h2 className="mt-2 font-serif text-[clamp(19px,1.7vw,24px)] leading-snug text-ink">“{kase.challengeQuestion}”</h2>
              <div className="mt-3">
                {writing ? (
                  <PaperArea autoFocus rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Your answer…" maxLength={3000} aria-label="Your answer, written" />
                ) : (
                  <LiveWords heard={rec.heard} interim={rec.interim} placeholder={rec.state === "done" ? "Recorded." : "Answer aloud. Short and specific wins."} />
                )}
              </div>
              <div className="mt-4 rounded-[3px] border-2 border-oxblood/60 bg-oxblood/[0.04] px-4 py-3">
                <label htmlFor="proof" className="flex items-center justify-between gap-3 font-type text-[12px] tracking-[0.14em] text-oxblood uppercase">
                  <span>Proof that backs this up</span>
                  <span className="rounded-[2px] bg-oxblood px-1.5 py-0.5 text-[10px] text-paper">Required</span>
                </label>
                <input
                  id="proof"
                  type="url"
                  inputMode="url"
                  required
                  value={proof}
                  onChange={(e) => setProof(e.target.value)}
                  placeholder="https://your-site.com, a post, a repo, a deck…"
                  className="mt-2 block w-full border-0 border-b border-ink/40 bg-transparent px-0 py-1.5 font-type text-[16px] text-ink placeholder:text-ink/40 focus:border-ink focus:ring-0 focus:outline-none"
                />
                <p className="mt-1.5 font-serif text-[12px] text-ink/65">The Keeper won&apos;t open it. It goes on your case file for {recipient.name} to check.</p>
              </div>
              <FormError error={error} />
              <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-ink/15 pt-4">
                {writing ? (
                  <button type="button" onClick={() => setWriting(false)} className="inline-flex min-h-11 items-center font-type text-[13px] text-ink/70 underline decoration-ink/30 underline-offset-4 hover:text-ink">
                    Speak it instead
                  </button>
                ) : (
                  <RecorderBar rec={rec} idleLabel="Answer" onWrite={() => (rec.stop(), setWriting(true))} />
                )}
                {(writing || rec.state === "done") && <PaperButton onClick={submitAnswer}>Give my answer</PaperButton>}
              </div>
            </Paper>
          )}

          {stage === "needs_text" && (
            <Paper id="needs-text" ruled className="max-h-[calc(100dvh-14vh-96px-var(--kb,0px))] w-full max-w-[640px] overflow-y-auto overscroll-contain pt-5 pr-5 pb-5 pl-12 sm:pt-6 sm:pr-8 sm:pb-6 sm:pl-16">
              <PaperHeading kicker="The recording machine jammed">Write it down instead</PaperHeading>
              <PaperArea autoFocus rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="What you said, in a few sentences." aria-label="Your case, written" />
              <FormError error={error} />
              <div className="mt-4 flex justify-end border-t border-ink/15 pt-4">
                <PaperButton onClick={submitWritten}>Hand it over</PaperButton>
              </div>
            </Paper>
          )}

          {stage === "verdict" && kase && settled && (
            <Verdict
              kase={kase}
              recipient={recipient}
              visitorEmail={visitor.email}
              onRetry={() => {
                hush();
                setSession(null);
                setKase(null);
                setSettled(null);
                setDraft("");
                setProof("");
                setWriting(false);
                setError(null);
                rec.reset();
                setStage("speak");
                say("listen");
              }}
            />
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}

function Verdict({ kase, recipient, visitorEmail, onRetry }: { kase: VisitorCase; recipient: Recipient; visitorEmail: string; onRetry: () => void }) {
  const surfaced = kase.status === "surfaced";
  const held = kase.status === "held";
  return (
    <Paper id="verdict" className="max-h-[calc(100dvh-14vh-96px-var(--kb,0px))] w-full max-w-[600px] overflow-y-auto px-7 pt-6 pb-5" tilt={-0.8}>
      <div className="flex flex-col-reverse items-start gap-3 sm:flex-row sm:justify-between sm:gap-4">
        <PaperHeading kicker={`Case file · ${recipient.name}`}>{surfaced ? "Access granted" : held ? "Filed, unread" : "Not today"}</PaperHeading>
        <StampMark tone={surfaced || held ? "oxblood" : "ink"} delay={0.05}>
          {surfaced ? "Surfaced" : held ? "Received" : "Not today"}
        </StampMark>
      </div>
      <p className="font-serif text-[16px] leading-relaxed text-ink/85">
        {surfaced ? (
          <>{recipient.name} has been notified and your case is on their desk. Any reply arrives by email, in one thread you can answer.</>
        ) : held ? (
          <>The Keeper couldn&apos;t rule tonight, so your case went to {recipient.name} as-is. Nothing was lost.</>
        ) : (
          <>{kase.feedback ?? `This one didn't meet ${recipient.name}'s rules. It's kept on file, not thrown away.`}</>
        )}
      </p>
      {surfaced && kase.feedback && <p className="mt-2 font-serif text-[15px] leading-relaxed text-ink/75">{kase.feedback}</p>}
      {kase.improve && kase.improve.length > 0 && (
        <div className="mt-3">
          <p className="font-type text-[12px] tracking-[0.14em] text-ink/60 uppercase">{surfaced ? "For the conversation ahead" : "To make a stronger case"}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 font-serif text-[15px] text-ink/85">
            {kase.improve.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 font-serif text-[13px] text-ink/65">
        The Keeper&apos;s full notes are on their way to <span className="font-type">{visitorEmail}</span>.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink/15 pt-4">
        {!surfaced && !held ? <PaperButton onClick={onRetry}>Try again</PaperButton> : <span />}
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          <Link href="/" className="inline-flex min-h-11 items-center font-type text-[13px] text-ink/60 underline decoration-ink/30 underline-offset-4 hover:text-ink">
            What is Wicket?
          </Link>
          <Link href="/office" className="inline-flex min-h-11 items-center font-type text-[13px] text-ink/60 underline decoration-ink/30 underline-offset-4 hover:text-ink">
            Get a door
          </Link>
        </div>
      </div>
    </Paper>
  );
}

/** What was heard, in full, readable and scrollable before the Keeper rules. */
function Transcript({ text, pending }: { text?: string | null; pending: string }) {
  return (
    <div className="max-h-[22vh] overflow-y-auto overscroll-contain rounded-[2px] border border-ink/15 bg-ink/[0.03] px-3 py-2" tabIndex={0} aria-label="Transcript">
      <p className="font-type text-[15px] leading-[25px] whitespace-pre-wrap text-ink/85">{text ?? <span className="text-ink/50">{pending}</span>}</p>
    </div>
  );
}

function FormError({ error }: { error: string | null }) {
  return (
    <AnimatePresence>
      {error && (
        <motion.p
          role="alert"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-3 font-serif text-[14px] text-oxblood "
        >
          {error}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/** Subtitles arrive at speaking pace, not all at once. */
function TypeOn({ text }: { text: string }) {
  const [n, setN] = useState(0);
  // Remounted per line (the subtitle is keyed), so it always starts from zero.
  useEffect(() => {
    const id = setInterval(() => setN((v) => (v >= text.length ? (clearInterval(id), v) : v + 2)), 26);
    return () => clearInterval(id);
  }, [text]);
  return (
    <>
      <span>{text.slice(0, n)}</span>
      <span className="opacity-0">{text.slice(n)}</span>
    </>
  );
}

/** How much of the screen the on-screen keyboard covers, so the paper can sit above it. */
function useKeyboardInset() {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setInset(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    vv.addEventListener("resize", on);
    vv.addEventListener("scroll", on);
    return () => {
      vv.removeEventListener("resize", on);
      vv.removeEventListener("scroll", on);
    };
  }, []);
  return inset;
}
