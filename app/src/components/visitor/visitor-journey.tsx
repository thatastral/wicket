"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DoorExperience } from "@/components/scenes/door/door-experience";
import type { KeeperMood, OfficeShot } from "@/components/scenes/office/office-scene";
import { FilmGrain, ProjectorVeil } from "@/components/cinema/film";
import { Icon, type IconName } from "@/components/game/icon";
import { GameButton, GameTag, IconTile, ResourcePill } from "@/components/game/kit";
import { Area, Field, Note, Panel, PanelHeading } from "./paper";
import { LiveWords, RecordButton, RecorderBar, TypeInstead, mmss } from "./recorder";
import { SPRING, Shade, StageTabs, Subtitle, TopBar, type Tab } from "./hud";
import { KeeperFace } from "./keeper-face";
import { shortName } from "./names";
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

  const proofOk = PROOF_RE.test(normaliseProof(proof));
  const thinking = stage === "reading" || stage === "deliberating" || stage === "sending";
  const ruled = stage === "verdict" && !!kase && !!settled;
  const panelMax = `calc(100dvh - ${thinking ? 300 : 108}px - var(--kb, 0px))`;

  // The left rail: where the visitor is in the journey.
  const asked = !!kase?.challengeQuestion || stage === "challenge" || stage === "deliberating";
  const tabs: Tab[] = [
    {
      title: "Your plea",
      art: "door",
      current: ["arrive", "slip", "speak", "sending", "needs_text"].includes(stage),
      tag: ["arrive", "slip", "speak", "sending", "needs_text"].includes(stage) ? { label: "Now", tone: "gold" } : { label: "Done", tone: "jade" },
    },
    {
      title: "His question",
      art: "keeper",
      current: stage === "challenge",
      locked: !asked && stage !== "verdict",
      tag:
        stage === "challenge"
          ? { label: "Now", tone: "gold" }
          : stage === "deliberating" || (stage === "verdict" && asked)
            ? { label: "Done", tone: "jade" }
            : stage === "verdict"
              ? { label: "Skipped", tone: "dark" }
              : undefined,
    },
    {
      title: "The ruling",
      art: "desk",
      current: stage === "verdict",
      locked: stage !== "verdict",
      tag: stage === "verdict" ? { label: "New", tone: "gold" } : undefined,
    },
  ];

  const pills =
    stage === "challenge" ? (
      <>
        <ResourcePill icon="microphone" color="#ff8a7a">
          <span className="tabular-nums" aria-label={`Recorded ${mmss(rec.elapsed)}`}>
            {mmss(rec.elapsed)}
          </span>
        </ResourcePill>
        <ResourcePill icon="linked-rings" color="#9cf2bf">
          <span aria-label={proofOk ? "Proof added" : "Proof still needed"}>
            <span className="hidden sm:inline">Proof </span>
            {proofOk ? "1/1" : "0/1"}
          </span>
        </ResourcePill>
      </>
    ) : null;

  return (
    <main className="fixed inset-0 overflow-hidden bg-night font-ui" style={{ ["--kb" as string]: `${kb}px` }}>
      <motion.div className="gate-weave absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.1 }}>
        <OfficeScene mood={mood} shot={shot} slam={slam} />
      </motion.div>
      <ProjectorVeil />
      <Shade bottom={stage !== "verdict"} />
      <FilmGrain opacity={0.07} />

      <TopBar pills={pills} hideLogoOnMobile={stage === "challenge"} />
      <StageTabs label="Your case" tabs={tabs} />

      {thinking && <KeeperThinking status={kase?.status ?? "received"} stage={stage} since={since} />}

      {/* Everything slid across the desk sits at the bottom, clear of the rail and above the keyboard. */}
      <div
        className={`fixed inset-x-0 z-40 flex flex-col items-center gap-4 px-3 sm:px-6 xl:pr-12 xl:pl-[340px] ${ruled ? "hidden" : ""}`}
        style={{ bottom: `calc(max(14px, env(safe-area-inset-bottom)) + ${kb}px)` }}
      >
        {/* The Keeper's subtitle sits above the panel, never on it */}
        <div className={`pointer-events-none min-h-[44px] w-full items-end justify-center ${stage === "challenge" ? "hidden" : "flex"}`} aria-live="polite">
          <AnimatePresence mode="wait">
            {line && (
              <motion.div
                key={line.key}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.2 }}
              >
                <Subtitle>
                  <TypeOn text={line.text} />
                </Subtitle>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence mode="wait">
          {stage === "slip" && (
            <Panel id="slip" className="w-full max-w-[560px] overflow-y-auto overscroll-contain px-5 pt-5 pb-5 sm:px-7 sm:pt-6 sm:pb-6">
              <form
                style={{ maxHeight: panelMax }}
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
                <PanelHeading kicker="Before you knock">Who are you?</PanelHeading>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="name" name="name" label="Your name" autoComplete="name" required defaultValue={visitor.name} />
                  <Field
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    label="Your email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    defaultValue={visitor.email}
                    hint="The Keeper's ruling and any reply come here. Kept private until you both write."
                  />
                </div>
                <FormError error={error} />
                <div className="mt-6 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <Note className="sm:max-w-[250px]">Next, you&apos;ll say your case out loud. A minute is plenty.</Note>
                  <GameButton type="submit" tone="jade" className="w-full sm:w-auto">
                    Continue
                    <Icon name="ui-arrow-right" className="size-[0.9em]" />
                  </GameButton>
                </div>
              </form>
            </Panel>
          )}

          {(stage === "speak" || stage === "sending") && (
            <Panel id="speak" className="w-full max-w-[640px] overflow-y-auto overscroll-contain px-5 pt-5 pb-5 sm:px-7 sm:pt-6 sm:pb-6">
              <div style={{ maxHeight: panelMax }}>
                <PanelHeading kicker={`Your plea to ${recipient.name}`}>Make your case</PanelHeading>
                {writing ? (
                  <Area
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
                        ? "The Keeper can't hear you. Allow the microphone in your browser, or type it instead."
                        : rec.state === "unsupported"
                          ? "This browser won't record. Type your case instead."
                          : rec.state === "recording"
                            ? "Listening…"
                            : rec.state === "done"
                              ? "Recorded. The Keeper will write it down properly."
                              : "Who you are, what you want, and why them."
                    }
                  />
                )}
                {recipient.mustInclude && recipient.mustInclude.length > 0 && !writing && rec.state === "idle" && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="font-ui text-[14px] font-medium text-cream/70">{shortName(recipient.name)} asks you to mention</span>
                    {recipient.mustInclude.map((m) => (
                      <GameTag key={m} tone="dark">
                        {m}
                      </GameTag>
                    ))}
                  </div>
                )}
                <FormError error={error} />
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-line/80 pt-4">
                  {writing ? (
                    <TypeInstead onClick={() => setWriting(false)} label="Speak it instead" icon="ui-microphone" />
                  ) : (
                    <RecorderBar rec={rec} onWrite={() => (rec.stop(), setWriting(true))} />
                  )}
                  {(writing || rec.state === "done") && (
                    <GameButton tone="jade" onClick={submitCase} disabled={stage === "sending"} className="w-full sm:w-auto">
                      {stage === "sending" ? "Handing over…" : "Submit my case"}
                    </GameButton>
                  )}
                </div>
              </div>
            </Panel>
          )}

          {(stage === "reading" || stage === "deliberating") && (
            <Panel id="reading" className="w-full max-w-[600px] px-5 pt-5 pb-5 sm:px-7 sm:pt-6">
              {stage === "reading" ? (
                <>
                  <PanelHeading kicker="Filed. The Keeper is reading">What you said</PanelHeading>
                  <Transcript text={kase?.transcript} pending="Writing down your words, exactly as you said them…" />
                  <Note className="mt-3">You can close this page. Your case is on file and the answer will reach you by email.</Note>
                </>
              ) : (
                <>
                  <PanelHeading kicker="Filed. You can leave now">Your case is filed</PanelHeading>
                  {kase?.challengeQuestion && (
                    <p className="mb-2 font-ui text-[13px] font-semibold text-cream/60">Your answer to: {kase.challengeQuestion}</p>
                  )}
                  <Transcript text={kase?.challengeAnswer} pending="Writing down your answer, exactly as you said it…" />
                  <Note className="mt-3">
                    Whatever the Keeper decides, his answer and his reasons will reach you at <span className="text-cream">{visitor.email || "your email"}</span>.
                  </Note>
                </>
              )}
            </Panel>
          )}

          {stage === "challenge" && kase?.challengeQuestion && (
            <Panel
              id="challenge"
              className="mt-[60px] w-full max-w-[1060px] px-4 pt-[58px] pb-4 sm:mt-[56px] sm:px-6 sm:pb-6 md:pt-6 md:pl-[184px] md:pr-7"
            >
              {/* The Keeper himself, leaning out of the frame */}
              <div className="absolute -top-[48px] left-4 flex items-end gap-3 md:top-[-50px] md:left-[26px] md:w-[132px] md:flex-col md:items-center md:gap-3.5">
                <KeeperFace className="size-[92px] md:size-[128px]" />
                <span className="mb-1 rounded-[10px] border-[3px] border-line bg-[linear-gradient(180deg,var(--color-jade-hi),var(--color-jade))] px-3 py-1 font-game text-[17px] leading-none text-jade-ink shadow-[0_3px_0_rgba(0,0,0,.5)] md:mb-0 md:text-[18px]">
                  The Keeper
                </span>
              </div>

              <div className="overflow-y-auto overscroll-contain" style={{ maxHeight: `calc(100dvh - 190px - var(--kb, 0px))` }}>
                <h2 className="pt-2 font-ui text-[19px] leading-[27px] font-bold text-[#fffaf0] sm:text-[24px] sm:leading-[33px] lg:text-[27px] lg:leading-[37px]">
                  <span className="sr-only">The Keeper asks: </span>“<Highlight text={kase.challengeQuestion} />”
                </h2>

                {(writing || rec.state !== "idle") && (
                  <div className="mt-4">
                    {writing ? (
                      <Area autoFocus rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Your answer…" maxLength={3000} aria-label="Your answer, written" />
                    ) : (
                      <LiveWords
                        compact
                        heard={rec.heard}
                        interim={rec.interim}
                        placeholder={
                          rec.state === "done"
                            ? "Recorded."
                            : rec.state === "denied"
                              ? "The Keeper can't hear you. Allow the microphone, or type it instead."
                              : rec.state === "unsupported"
                                ? "This browser won't record. Type your answer instead."
                                : "Listening… short and specific wins."
                        }
                      />
                    )}
                  </div>
                )}

                <label htmlFor="proof" className="mt-5 flex items-center gap-2.5 font-game text-[17px] text-cream">
                  Proof that backs this up
                  <GameTag className="h-6! text-[13px]!">Required</GameTag>
                </label>
                <div className="mt-2.5 flex items-center gap-2.5 sm:gap-3.5">
                  <div className="relative min-w-0 flex-1">
                    <Icon name="ui-link" className="pointer-events-none absolute top-1/2 left-4 size-[22px] -translate-y-1/2 text-gold" />
                    <input
                      id="proof"
                      type="url"
                      inputMode="url"
                      autoComplete="url"
                      required
                      value={proof}
                      onChange={(e) => setProof(e.target.value)}
                      placeholder="your-site.com, a post, a repo…"
                      aria-describedby="proof-note"
                      className={`field-game h-[50px] min-h-0! pr-3 pl-12 sm:h-[56px] ${proofOk ? "" : "is-required"}`}
                    />
                  </div>
                  {!writing && <RecordButton rec={rec} idleLabel="Answer" compact />}
                  {(writing || rec.state === "done") && (
                    <GameButton
                      tone="jade"
                      onClick={submitAnswer}
                      aria-label="Give my answer"
                      className="size-[50px] shrink-0 min-h-0! rounded-[14px]! p-0! text-[20px]! sm:size-auto sm:min-h-[56px]! sm:px-5!"
                    >
                      <Icon name="ui-paper-plane-tilt" className="size-[22px]" />
                      <span className="hidden sm:inline">Send</span>
                    </GameButton>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
                  <Note className="text-[13px]!" >
                    <span id="proof-note">The Keeper won&apos;t open it. It goes on your file for {shortName(recipient.name)} to check.</span>
                  </Note>
                  {writing ? (
                    <TypeInstead onClick={() => setWriting(false)} label="Speak it instead" icon="ui-microphone" />
                  ) : (
                    rec.state !== "recording" && <TypeInstead onClick={() => (rec.stop(), setWriting(true))} />
                  )}
                </div>
                <FormError error={error} />
              </div>
            </Panel>
          )}

          {stage === "needs_text" && (
            <Panel id="needs-text" className="w-full max-w-[640px] overflow-y-auto overscroll-contain px-5 pt-5 pb-5 sm:px-7 sm:pt-6 sm:pb-6">
              <div style={{ maxHeight: panelMax }}>
                <PanelHeading kicker="The recording didn't come through">Type it instead</PanelHeading>
                <Area autoFocus rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="What you said, in a few sentences." aria-label="Your case, written" />
                <FormError error={error} />
                <div className="mt-4 flex justify-end">
                  <GameButton tone="jade" onClick={submitWritten} className="w-full sm:w-auto">
                    Submit my case
                  </GameButton>
                </div>
              </div>
            </Panel>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {ruled && (
          <Verdict
            kase={kase!}
            recipient={recipient}
            visitorEmail={visitor.email}
            line={line}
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
    </main>
  );
}

const PROOF_RE = /^https?:\/\/[^\s.]+\.[^\s]{2,}/;
const normaliseProof = (p: string) => (p.trim().startsWith("http") ? p.trim() : p.trim() ? `https://${p.trim()}` : "");

/** Gold on the one word the Keeper leans on, if he leans on one. */
function Highlight({ text }: { text: string }) {
  const m = text.match(/\b(precisely|exactly|specifically|really|why|who)\b/i);
  if (!m || m.index === undefined) return <>{text}</>;
  return (
    <>
      {text.slice(0, m.index)}
      <span className="text-gold">{m[0]}</span>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

type Slot = { icon: IconName; tone: "jade" | "gold" | "violet" | "ember"; title: string; body: string };

function Verdict({
  kase,
  recipient,
  visitorEmail,
  line,
  onRetry,
}: {
  kase: VisitorCase;
  recipient: Recipient;
  visitorEmail: string;
  line: { text: string; key: number } | null;
  onRetry: () => void;
}) {
  const reduce = useReducedMotion();
  const surfaced = kase.status === "surfaced";
  const held = kase.status === "held";
  const declined = !surfaced && !held;
  const who = shortName(recipient.name);
  // Scores stay internal today; if the visitor view ever carries one, it shows.
  const score = (kase as VisitorCase & { score?: number | null }).score ?? null;
  const medals = surfaced ? 4 : held ? 2 : 1;

  const title = surfaced ? "Access granted" : held ? "Filed, unread" : "Not today";
  const heading = surfaced ? "Case cleared!" : held ? "Sent as it is" : "Not this time";
  const feedback = surfaced
    ? kase.feedback ?? `${recipient.name} has been told, and your case is on their desk.`
    : held
      ? `The Keeper couldn't rule tonight, so your case went to ${recipient.name} as it is. Nothing was lost.`
      : kase.feedback ?? `This one didn't meet ${recipient.name}'s rules. It's kept on file, not thrown away.`;

  const slots: Slot[] = declined
    ? (kase.improve ?? []).slice(0, 3).map((tip, i) => ({
        icon: (["scroll-unfurled", "chat-bubble", "linked-rings"] as const)[i],
        tone: (["gold", "jade", "violet"] as const)[i],
        title: `Tip ${i + 1}`,
        body: tip,
      }))
    : [
        { icon: "paper-plane", tone: "jade", title: `${who} is told`, body: surfaced ? "Notified right away" : "Your case, as you said it" },
        { icon: "envelope", tone: "gold", title: "One thread", body: "Reply like any email" },
        { icon: "padlock", tone: "violet", title: "Stay private", body: "Until you've both written" },
      ];

  const stagger = (i: number) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.94 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { ...SPRING, delay: 0.45 + i * 0.07 },
  });

  return (
    <motion.div className="fixed inset-0 z-[25]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      {/* the room falls back; light breaks behind the card */}
      <div aria-hidden className="absolute inset-0 bg-[rgba(8,6,5,.55)] backdrop-blur-[5px]" />
      <div className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div className="relative flex min-h-full flex-col items-center overflow-clip px-4 pt-[max(84px,calc(env(safe-area-inset-top)+72px))] pb-[max(16px,env(safe-area-inset-bottom))] sm:px-8 sm:pt-28 xl:block xl:p-0">
          {/* The card */}
          <div className="relative aspect-[380/560] w-[min(260px,62vw,calc((100dvh-430px)*0.68))] min-w-[190px] shrink-0 sm:w-[min(300px,calc((100dvh-470px)*0.68))] xl:absolute xl:top-1/2 xl:left-[calc(50%-60px)] xl:w-[min(380px,calc((100dvh-200px)*0.68))] xl:-translate-x-1/2 xl:-translate-y-[48%]">
          {/* light breaks directly behind the card, centred on it (margins, not transforms: the spin owns transform) */}
          <div
            aria-hidden
            className={`pointer-events-none absolute top-1/2 left-1/2 -mt-[900px] -ml-[900px] size-[1800px] ${declined ? "" : "rays-game"}`}
            style={
              declined
                ? {
                    background: "repeating-conic-gradient(from 0deg, rgba(210,63,48,.09) 0 8deg, transparent 8deg 22deg)",
                    WebkitMask: "radial-gradient(circle, #000 8%, transparent 46%)",
                    mask: "radial-gradient(circle, #000 8%, transparent 46%)",
                  }
                : held
                  ? { opacity: 0.55 }
                  : undefined
            }
          />
          <motion.div
            role="img"
            aria-label={`${title}${score !== null ? `, Keeper's score ${score}` : ""}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotate: -10, y: 30 }}
            animate={{ opacity: 1, scale: 1, rotate: -2, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20, mass: 0.9, delay: 0.1 }}
            className="relative size-full rounded-[22px] border-4 border-line p-[10px]"
            style={{
              background: declined
                ? "linear-gradient(150deg,#8d8a86,#5b5651 35%,#3d3936 65%,#7a746e 85%,#2a2623)"
                : "linear-gradient(150deg,#fff1b8,var(--color-gold) 35%,#e0a12d 65%,#fff0b0 85%,var(--color-gold-lo))",
              boxShadow: declined
                ? "inset 0 4px 0 rgba(255,255,255,.3), 0 8px 0 var(--color-line)"
                : `inset 0 4px 0 rgba(255,255,255,.6), 0 8px 0 var(--color-line), 0 0 90px rgba(255,210,90,${held ? 0.2 : 0.45})`,
            }}
          >
            <div className="relative h-full overflow-hidden rounded-[13px] border-[3px] border-line bg-panel-2">
              <div
                aria-hidden
                className="absolute inset-0 bg-cover bg-no-repeat"
                style={{ backgroundImage: "url(/assets/keeper.png)", backgroundPosition: "50% 26%", filter: declined ? "grayscale(.6) brightness(.8)" : undefined }}
              />
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgba(10,8,6,.96)_0_34%,transparent_64%)]" />
              <div aria-hidden className="absolute top-[3%] left-1/2 flex -translate-x-1/2 gap-1">
                {Array.from({ length: 4 }, (_, i) => (
                  <motion.span
                    key={i}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.4 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ ...SPRING, delay: 0.55 + i * 0.08 }}
                  >
                    <Icon
                      name="star-medal"
                      className={`size-[clamp(22px,2.2vw,30px)] drop-shadow-[0_2px_0_#000] ${i < medals ? "text-gold" : "text-[#5b5651] opacity-70"}`}
                    />
                  </motion.span>
                ))}
              </div>
              <div className="absolute inset-x-2 bottom-[7%] text-center">
                <p className="title-game text-[clamp(34px,4vw,56px)] text-[#fffaf0]">
                  {title.split(" ").map((w, i) => (
                    <span key={i} className="block">
                      {w}
                    </span>
                  ))}
                </p>
                {score !== null && <p className="mt-3 font-game text-[clamp(16px,1.6vw,22px)] text-gold [text-shadow:0_2px_0_#000]">Keeper&apos;s score {score}</p>}
              </div>
            </div>
            <motion.span
              aria-hidden
              className="absolute -top-[22px] -right-[22px] text-[#c33a2c] drop-shadow-[0_4px_0_var(--color-line)]"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 2.2, rotate: -30 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 520, damping: 22, delay: 0.75 }}
            >
              <Icon name="wax-seal" className={`size-[clamp(60px,5.6vw,84px)] ${declined ? "text-[#6e6a66]" : ""}`} />
            </motion.span>
          </motion.div>
          </div>

          {/* The block beside it: what happened, what happens next */}
          <section
            aria-labelledby="ruling-heading"
            className="relative mt-6 flex w-full max-w-[460px] flex-1 flex-col xl:absolute xl:right-12 xl:bottom-14 xl:mt-0 xl:w-[404px] xl:max-w-none xl:flex-none"
          >
            <motion.h2 id="ruling-heading" {...stagger(0)} className="title-game-sm text-center text-[32px] text-[#fffaf0] xl:text-left xl:text-[40px]">
              {heading}
            </motion.h2>
            <motion.p {...stagger(1)} className="mt-2.5 text-center font-ui text-[15px] leading-[22px] font-medium text-cream/75 xl:text-left xl:text-[16px] xl:leading-[24px]">
              {feedback}
            </motion.p>
            {line && (
              <motion.p
                key={line.key}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-2 hidden text-center font-ui text-[14px] leading-[20px] font-medium text-cream/60 sm:block xl:text-left"
                aria-live="polite"
              >
                <span className="font-game text-jade-hi">The Keeper</span> · {line.text}
              </motion.p>
            )}

            {declined && slots.length > 0 && (
              <motion.p {...stagger(2)} className="mt-4 text-center font-game text-[17px] text-cream xl:text-left">
                To make a stronger case
              </motion.p>
            )}
            {slots.length > 0 && (
              <ul className={`grid gap-2.5 sm:gap-3 ${declined ? "mt-2.5" : "mt-4 grid-cols-3 xl:mt-[18px]"}`}>
                {slots.map((s, i) =>
                  declined ? (
                    <motion.li key={s.body} {...stagger(3 + i)} className="chunk flex items-center gap-3 rounded-[14px] bg-[linear-gradient(180deg,#2f2823,#1c1714)] p-2.5">
                      <IconTile icon={s.icon} tone={s.tone} className="size-11" />
                      <span className="font-ui text-[14px] leading-[19px] font-medium text-cream/85">{s.body}</span>
                    </motion.li>
                  ) : (
                    <motion.li
                      key={s.title}
                      {...stagger(3 + i)}
                      className="chunk rounded-[16px] bg-[linear-gradient(180deg,#2f2823,#1c1714)] px-1.5 pt-3 pb-2.5 text-center sm:px-2 sm:pt-3.5 sm:pb-3"
                    >
                      <IconTile icon={s.icon} tone={s.tone} className="mx-auto size-12 sm:size-14" />
                      <b className="mt-2 block font-game text-[15px] leading-tight font-normal text-[#fffaf0] sm:mt-2.5 sm:text-[17px]">{s.title}</b>
                      <span className="mt-0.5 block font-ui text-[12px] leading-[16px] font-medium text-cream/65 sm:text-[12.5px] sm:leading-[17px]">{s.body}</span>
                    </motion.li>
                  ),
                )}
              </ul>
            )}
            {surfaced && kase.improve && kase.improve.length > 0 && (
              <motion.p {...stagger(6)} className="mt-3 text-center font-ui text-[13px] leading-[19px] font-medium text-cream/60 xl:text-left">
                <span className="text-cream/85">For the conversation ahead:</span> {kase.improve.join(" ")}
              </motion.p>
            )}
            {visitorEmail && (
              <motion.p {...stagger(7)} className="mt-3 text-center font-ui text-[13px] font-medium text-cream/50 xl:text-left">
                The Keeper&apos;s full notes are on their way to <span className="text-cream/80">{visitorEmail}</span>.
              </motion.p>
            )}

            <motion.div {...stagger(8)} className="sticky bottom-0 -mx-4 mt-auto flex flex-col gap-3.5 bg-[linear-gradient(0deg,rgba(8,6,5,.92)_60%,transparent)] px-4 pt-6 pb-1 sm:-mx-8 sm:px-8 xl:static xl:mx-0 xl:mt-[22px] xl:bg-none xl:px-0 xl:pb-0 xl:flex-row xl:flex-wrap xl:gap-x-4 xl:gap-y-3.5 xl:pt-0">
              {declined ? (
                <>
                  <GameButton tone="jade" onClick={onRetry} className="w-full">
                    Try again
                  </GameButton>
                  <div className="grid grid-cols-2 gap-3 xl:w-full xl:gap-4">
                    <Link href="/" className="btn-game btn-cream min-h-[50px]! text-[18px]! xl:min-h-[56px]!">
                      What is Wicket?
                    </Link>
                    <Link href="/office" className="btn-game btn-cream min-h-[50px]! text-[18px]! xl:min-h-[56px]!">
                      Get your own door
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <Link href="/" className="btn-game btn-jade w-full xl:w-auto xl:min-w-[124px]">
                    Done
                  </Link>
                  <Link href="/office" className="btn-game btn-cream w-full xl:w-auto">
                    Get your own door
                  </Link>
                </>
              )}
            </motion.div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}

/** What was heard, in full, readable and scrollable before the Keeper rules. */
function Transcript({ text, pending }: { text?: string | null; pending: string }) {
  return (
    <div
      className="max-h-[22vh] overflow-y-auto overscroll-contain rounded-[14px] border-[3px] border-line bg-[#0f0c0a] px-4 py-3 shadow-[inset_0_3px_0_rgba(0,0,0,.6)]"
      tabIndex={0}
      aria-label="Transcript"
    >
      <p className="font-ui text-[15px] leading-[24px] font-medium whitespace-pre-wrap text-[#fffaf0]">{text ?? <span className="text-cream/45">{pending}</span>}</p>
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
          className="mt-3 flex items-start gap-2 font-ui text-[14px] leading-[20px] font-semibold text-[#ff9b8c]"
        >
          <Icon name="ui-warning" className="mt-px size-[18px] shrink-0" />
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

/** How much of the screen the on-screen keyboard covers, so the panel can sit above it. */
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
