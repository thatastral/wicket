"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { Chip, DeskShell, Label, MedalRow, PanelBanner, RulingTag, UrgentTag, springIn, timeAgo } from "./desk-shell";
import { office, SAMPLE_CASES, type CaseFile as Case } from "@/lib/client/office";
import { Icon, type IconName } from "@/components/game/icon";
import { GameButton, GameTag, IconTile } from "@/components/game/kit";

const enter = (i = 0) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { ...springIn, delay: i * 0.05 } });

/** The protected case file: what the visitor said, what the Keeper made of it, and your reply. */
export function CaseFileView({ id }: { id: string }) {
  const params = useSearchParams();
  const token = params.get("t");
  const sample = params.get("sample") === "1" || id.startsWith("sample-");
  const [kase, setKase] = useState<Case | null>(() => (sample ? (SAMPLE_CASES.find((c) => c.id === id) ?? SAMPLE_CASES[0]) : null));
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    if (sample) return;
    office.caseFile(id, token).then(setKase).catch((e) => setError(e instanceof Error ? e.message : "This case file is sealed."));
  }, [id, token, sample]);

  const act = async (action: "respond" | "decline" | "defer") => {
    if (!kase) return;
    if (action === "respond" && !reply.trim()) return setError("Write your reply first.");
    setBusy(action);
    setError(null);
    try {
      if (sample) {
        setKase({
          ...kase,
          recipientStatus: action === "respond" ? "replied" : action === "decline" ? "declined" : "deferred",
          thread: reply.trim() ? [...kase.thread, { id: String(Date.now()), author: "recipient", channel: "review", body: reply.trim(), at: new Date().toISOString() }] : kase.thread,
        });
      } else {
        setKase(await office.act(kase.id, token, action, reply.trim() || undefined));
      }
      setReply("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't go through. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const back = (
    <Link href={`/office${sample ? "?sample=1" : ""}`} className="btn-game btn-dark min-h-12! px-4! text-[18px]!">
      <Icon name="ui-arrow-left" className="size-[1.1em]" />
      Back to the inbox
    </Link>
  );

  if (error && !kase)
    return (
      <DeskShell nav={back}>
        <motion.div {...enter()} className="panel-game relative mx-auto mt-12 max-w-[520px] p-6 pt-8">
          <PanelBanner tone="ember" icon="wax-seal">
            Sealed
          </PanelBanner>
          <h1 className="title-game-sm text-[28px] text-cream">This case file is sealed</h1>
          <p className="mt-2 text-[16px] leading-relaxed text-cream/75">{error}</p>
        </motion.div>
      </DeskShell>
    );
  if (!kase)
    return (
      <DeskShell nav={back}>
        <div className="mt-24 flex flex-col items-center gap-4" role="status">
          <IconTile icon="scroll-unfurled" tone="gold" className="size-16 motion-safe:animate-pulse" />
          <p className="font-game text-[20px] text-cream/80">Loading the case…</p>
        </div>
      </DeskShell>
    );

  const passed = kase.status === "surfaced";
  const declined = kase.status === "declined";
  const notifiedBy = kase.notifications.filter((n) => n.status === "sent").map((n) => cap(n.channel.replace("visitor_email", "visitor email")));
  const first = kase.visitor.name.split(" ")[0];

  return (
    <DeskShell
      nav={back}
      aside={
        <div className="space-y-6 lg:sticky lg:top-6">
          <motion.div {...enter(2)} className="panel-game relative p-5 pt-7">
            <PanelBanner tone="gold" icon="door-watcher">
              The Keeper&apos;s reading
            </PanelBanner>
            {kase.verdict ? (
              <>
                <ul className="space-y-2.5">
                  {kase.verdict.reasons.map((r) => (
                    <li key={r} className="flex items-start gap-2.5 text-[15px] leading-snug text-cream/85">
                      <Icon name={declined ? "cancel" : "checked-shield"} className={`mt-0.5 size-[18px] shrink-0 ${declined ? "text-[#ff8a7a]" : "text-jade"}`} />
                      {r}
                    </li>
                  ))}
                </ul>
                {kase.verdict.missing.length > 0 && (
                  <div className="mt-4 rounded-[12px] border-[3px] border-line bg-ember/15 p-3">
                    <Label className="text-[#ff9b8a]!">Missing</Label>
                    <p className="mt-1 text-[14px] text-cream/85">{kase.verdict.missing.join(", ")}</p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[15px] text-cream/70">No ruling. It reached you without a review.</p>
            )}
            <p className="mt-4 border-t-2 border-dashed border-white/10 pt-3 text-[13px] leading-snug text-cream/55">An AI agent&apos;s judgement. Yours is the one that counts.</p>
          </motion.div>
          <motion.div {...enter(3)} className="panel-game relative p-5 pt-7">
            <PanelBanner tone="dark" icon="paper-plane">
              Delivery
            </PanelBanner>
            <ul className="space-y-2">
              {kase.notifications.length === 0 && <li className="text-[14px] text-cream/65">No notifications sent.</li>}
              {kase.notifications.map((n, i) => {
                const icon: IconName = n.channel === "telegram" ? "ui-telegram-logo" : "envelope";
                return (
                  <li key={i} className="flex items-center gap-3">
                    <IconTile icon={icon} tone={n.channel === "telegram" ? "violet" : "gold"} className="size-10" />
                    <span className="min-w-0 flex-1 font-game text-[16px] text-cream capitalize">{n.channel.replace("visitor_email", "visitor email")}</span>
                    <GameTag tone={n.status === "sent" ? "jade" : n.status === "failed" ? "ember" : "dark"}>{n.status === "pending" ? `Retrying (${n.attempts})` : n.status === "sent" ? "Sent" : n.status === "failed" ? "Failed" : n.status}</GameTag>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </div>
      }
    >
      <div className="space-y-7">
        {/* Header: who knocked, and the ruling card */}
        <motion.section {...enter(0)} id="case" className="panel-game relative p-5 pt-8 sm:p-7 sm:pt-9">
          <PanelBanner icon="scroll-unfurled">Case file</PanelBanner>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[14px] text-cream/60" suppressHydrationWarning>
                <Icon name={kase.inputMode === "voice" ? "ui-microphone" : "ui-keyboard"} className="size-4" />
                {kase.inputMode === "voice" ? "Spoken" : "Written"} · {timeAgo(kase.createdAt)}
              </p>
              <h1 className="title-game mt-2 text-[40px] break-words text-cream sm:text-[54px]">{kase.visitor.name}</h1>
              <p className="mt-2 text-[15px] break-all text-cream/70" title={kase.visitor.shared === false ? "Shown in full once you've both replied" : undefined}>
                {kase.visitor.email}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <RulingTag status={kase.status} />
                <Chip tone={kase.recipientStatus}>{cap(kase.recipientStatus)}</Chip>
                {kase.urgency === "high" && <UrgentTag />}
                {notifiedBy.length > 0 && <Chip tone="live">Sent by {notifiedBy.join(" and ")}</Chip>}
              </div>
            </div>
            <RulingCard score={kase.verdict?.score ?? null} passed={passed} declined={declined} />
          </div>

          <div className="mt-7 rounded-[16px] border-[3px] border-line bg-[#191411] p-4 sm:p-5">
            <Label>In brief</Label>
            <p className="mt-1.5 max-w-2xl text-[16px] leading-relaxed font-semibold text-cream sm:text-[18px]">{kase.summary}</p>
          </div>

          {kase.extracted && (
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["Who", kase.extracted.who, "door-watcher"],
                  ["The ask", kase.extracted.ask, "chat-bubble"],
                  ["Why you", kase.extracted.whyThisPerson, "key"],
                  ["Offers", kase.extracted.offered?.join("; ") || "None given", "chest"],
                ] as [string, string | undefined, IconName][]
              ).map(([k, v, icon]) => (
                <div key={k} className="flex gap-3 rounded-[14px] border-[3px] border-line bg-[#191411] p-3.5">
                  <IconTile icon={icon} tone="jade" className="size-10" />
                  <div className="min-w-0">
                    <dt className="font-game text-[15px] text-gold">{k}</dt>
                    <dd className="mt-0.5 text-[15px] leading-snug text-cream/85">{v || "None given"}</dd>
                  </div>
                </div>
              ))}
              {kase.extracted.linksMentioned && kase.extracted.linksMentioned.length > 0 && (
                <div className="rounded-[14px] border-[3px] border-line bg-[#191411] p-3.5 sm:col-span-2">
                  <dt className="font-game text-[15px] text-gold">Links mentioned</dt>
                  <dd className="mt-0.5 text-[14px] break-all text-cream/85">
                    {kase.extracted.linksMentioned.join(", ")} <span className="text-cream/50">(not opened by the Keeper)</span>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </motion.section>

        {/* The Keeper's question */}
        {kase.challenge && (
          <motion.section {...enter(1)} className="panel-game relative p-5 pt-8 sm:p-7 sm:pt-9">
            <PanelBanner tone="gold" icon="chat-bubble">
              The Keeper&apos;s question
            </PanelBanner>
            <div className="flex gap-4">
              <div className="hidden shrink-0 flex-col items-center gap-2 sm:flex">
                <span className="block size-[88px] overflow-hidden rounded-[16px] border-[3px] border-line bg-[#0f1a14] outline-3 outline-offset-2 outline-jade">
                  <Image src="/assets/keeper.png" alt="" width={176} height={176} className="size-full object-cover object-[50%_30%]" />
                </span>
                <GameTag tone="jade">The Keeper</GameTag>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[20px] leading-snug font-bold text-cream sm:text-[22px]">&ldquo;{kase.challenge.question}&rdquo;</p>
                <div className="mt-4 rounded-[14px] border-[3px] border-line bg-[#0f0c0a] p-4 shadow-[inset_0_3px_0_rgba(0,0,0,.55)]">
                  <Label>{first} answered</Label>
                  <p className="mt-1 text-[16px] leading-relaxed text-cream/85">{kase.challenge.answer ?? "No answer given."}</p>
                </div>
                {kase.proofUrl && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="flex items-center gap-1.5 font-game text-[15px] text-gold">
                      <Icon name="linked-rings" className="size-5 text-jade" />
                      Proof they gave
                    </span>
                    <a href={kase.proofUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-11 items-center text-[15px] font-semibold break-all text-jade-hi underline decoration-jade-hi/40 underline-offset-4 hover:decoration-jade-hi">
                      {kase.proofUrl}
                    </a>
                    <GameTag tone="dark">Not opened by the Keeper</GameTag>
                  </div>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {/* Transcript */}
        <motion.section {...enter(2)} className="panel-game p-4 sm:p-5">
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            aria-expanded={showTranscript}
            className="flex min-h-11 w-full items-center gap-3 rounded-[10px] text-left focus-visible:outline-3 focus-visible:outline-gold"
          >
            <IconTile icon="quill-ink" tone="violet" className="size-10" />
            <span className="flex-1 font-game text-[19px] text-cream">{showTranscript ? "Hide" : "Read"} everything they said</span>
            <Icon name="ui-arrow-right" className={`size-5 text-cream/60 transition-transform duration-200 ${showTranscript ? "rotate-90" : ""}`} />
          </button>
          <AnimatePresence initial={false}>
            {showTranscript && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 38 }} className="overflow-hidden">
                <p className="mt-4 rounded-[14px] border-[3px] border-line bg-[#0f0c0a] p-4 text-[16px] leading-7 whitespace-pre-wrap text-cream/85">{kase.transcript}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* Correspondence and reply */}
        <motion.section {...enter(3)} className="panel-game relative p-5 pt-8 sm:p-7 sm:pt-9">
          <PanelBanner icon="envelope">Your reply</PanelBanner>
          {kase.thread.length > 0 && (
            <ol className="mb-6 space-y-3" aria-label="Correspondence">
              {kase.thread.map((m) => {
                const mine = m.author === "recipient";
                return (
                  <li
                    key={m.id}
                    className={`max-w-[88%] rounded-[16px] border-[3px] border-line px-4 py-3 shadow-[0_4px_0_rgba(0,0,0,.5)] ${
                      mine ? "ml-auto rounded-br-[6px] bg-[linear-gradient(180deg,#2f6b4a,#1f4d34)]" : "rounded-bl-[6px] bg-[linear-gradient(180deg,#3a322b,#2a231e)]"
                    }`}
                  >
                    <p className="flex flex-wrap items-center gap-x-1.5 font-game text-[14px] text-cream/70" suppressHydrationWarning>
                      {mine ? "You" : m.author === "visitor" ? kase.visitor.name : "The Keeper"} · {timeAgo(m.at)}
                      {m.channel === "email" && (
                        <span className="inline-flex items-center gap-1">
                          · <Icon name="envelope" className="size-3.5" /> by email
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap text-cream">{m.body}</p>
                  </li>
                );
              })}
            </ol>
          )}
          <p className="text-[14px] text-cream/65">
            {kase.visitor.shared === false ? "Wicket delivers it by email and keeps both addresses private until you've both replied." : `Sent to ${kase.visitor.email} by email. Their reply comes back here.`}
          </p>
          <textarea
            rows={4}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={`Write to ${first}…`}
            aria-label="Your reply"
            className="field-game mt-3 block resize-y px-4 py-3 leading-relaxed"
          />
          {error && (
            <p role="alert" className="mt-3 flex items-center gap-2 text-[14px] font-semibold text-[#ff9b8a]">
              <Icon name="ui-warning" className="size-4 shrink-0" />
              {error}
            </p>
          )}
          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <ActionButton tone="dark" icon="hourglass" onClick={() => act("defer")} disabled={!!busy}>
                {busy === "defer" ? "Deferring…" : "Defer"}
              </ActionButton>
              <ActionButton tone="dark" icon="cancel" onClick={() => act("decline")} disabled={!!busy}>
                {busy === "decline" ? "Declining…" : reply.trim() ? "Decline with note" : "Decline"}
              </ActionButton>
            </div>
            <GameButton icon="paper-plane" onClick={() => act("respond")} disabled={!!busy || !reply.trim()} className="w-full sm:w-auto">
              {busy === "respond" ? "Sending…" : "Send reply"}
            </GameButton>
          </div>
        </motion.section>
      </div>
    </DeskShell>
  );
}

function ActionButton({ children, ...rest }: Parameters<typeof GameButton>[0] & { children: ReactNode }) {
  return (
    <GameButton {...rest} className="min-h-12! px-4! text-[18px]!">
      {children}
    </GameButton>
  );
}

/** The score, shown like the visitor's ruling card: gold rim, medal rarity row, big number. */
function RulingCard({ score, passed, declined }: { score: number | null; passed: boolean; declined: boolean }) {
  const label = passed ? "Access granted" : declined ? "Not today" : "Keeper's score";
  const rim = declined ? "bg-[linear-gradient(180deg,#ff8a7a,#d23f30_55%,#8e2219)]" : "bg-[linear-gradient(180deg,#ffe48a,#d9a43a_55%,#b3761b)]";
  return (
    <div className={`relative w-full shrink-0 rounded-[20px] border-[3px] border-line p-[5px] shadow-[0_6px_0_rgba(0,0,0,.55)] sm:w-[200px] ${rim}`}>
      <div className="relative flex items-center justify-between gap-3 overflow-hidden rounded-[15px] border-[3px] border-line bg-[radial-gradient(ellipse_at_50%_0%,#3a2c22,#120e0b_75%)] px-4 py-3 sm:flex-col sm:justify-start sm:gap-1 sm:px-3 sm:py-4">
        <div className="flex flex-col gap-1.5 sm:items-center">
          {score != null && <MedalRow score={score} className="size-5 sm:size-6" />}
          <p className={`font-game text-[16px] sm:hidden ${declined ? "text-[#ff9b8a]" : "text-gold"}`}>{label}</p>
        </div>
        <div className="flex items-baseline gap-1 sm:mt-1">
          <span className="title-game text-[52px] text-cream tabular-nums sm:text-[64px]">{score ?? "–"}</span>
          {score != null && <span className="font-game text-[18px] text-cream/50">/100</span>}
        </div>
        <p className={`hidden font-game text-[16px] sm:block ${declined ? "text-[#ff9b8a]" : "text-gold"}`}>{label}</p>
      </div>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
