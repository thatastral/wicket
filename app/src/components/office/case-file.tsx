"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { Chip, DeskShell, timeAgo } from "./desk-shell";
import { Paper, PaperArea, PaperButton, StampMark } from "@/components/visitor/paper";
import { office, SAMPLE_CASES, type CaseFile as Case } from "@/lib/client/office";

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
    <Link href={`/office${sample ? "?sample=1" : ""}`} className="inline-flex min-h-11 items-center font-type text-[13px] text-paper/65 underline underline-offset-4 hover:text-paper">
      ← Back to the tray
    </Link>
  );

  if (error && !kase)
    return (
      <DeskShell nav={back}>
        <Paper className="mx-auto mt-16 max-w-[520px] px-8 py-7">
          <p className="font-display text-[28px] font-extrabold uppercase">Sealed</p>
          <p className="mt-2 font-serif text-[16px] text-ink/75">{error}</p>
        </Paper>
      </DeskShell>
    );
  if (!kase)
    return (
      <DeskShell nav={back}>
        <p className="mt-24 text-center font-flourish text-[18px] text-paper/75 ">Loading the case…</p>
      </DeskShell>
    );

  const passed = kase.status === "surfaced";
  const notifiedBy = kase.notifications.filter((n) => n.status === "sent").map((n) => n.channel.replace("visitor_email", "visitor email"));

  return (
    <DeskShell
      nav={back}
      aside={
        <div className="sticky top-6 space-y-5">
          <div className="rounded-[2px] bg-black/45 p-5">
            <p className="font-flourish text-[17px] leading-tight text-paper/75 ">The Keeper&apos;s reading</p>
            {kase.verdict ? (
              <>
                <p className="mt-2 font-display text-[44px] leading-none font-extrabold tabular-nums">
                  {kase.verdict.score}
                  <span className="text-[20px] text-paper/65">/100</span>
                </p>
                <ul className="mt-3 space-y-1.5">
                  {kase.verdict.reasons.map((r) => (
                    <li key={r} className="font-serif text-[14px] leading-snug text-paper/80">· {r}</li>
                  ))}
                </ul>
                {kase.verdict.missing.length > 0 && <p className="mt-3 font-type text-[12px] text-[#ff9b8a]">Missing: {kase.verdict.missing.join(", ")}</p>}
              </>
            ) : (
              <p className="mt-2 font-serif text-[14px] text-paper/70 ">No ruling. It reached you without a review.</p>
            )}
            <p className="mt-4 border-t border-paper/10 pt-3 font-serif text-[12px] text-paper/65 ">An agent&apos;s judgement. Yours is the one that counts.</p>
          </div>
          <div className="rounded-[2px] bg-black/45 p-5">
            <p className="font-flourish text-[17px] leading-tight text-paper/75 ">Delivery</p>
            <ul className="mt-2 space-y-1">
              {kase.notifications.length === 0 && <li className="font-type text-[13px] text-paper/70">No notifications sent.</li>}
              {kase.notifications.map((n, i) => (
                <li key={i} className="flex justify-between font-type text-[13px] text-paper/75">
                  <span className="capitalize">{n.channel.replace("visitor_email", "visitor email")}</span>
                  <span className={n.status === "sent" ? "text-[#9fd1b8]" : n.status === "failed" ? "text-[#ff9b8a]" : "text-paper/65"}>
                    {n.status === "pending" ? `retrying (${n.attempts})` : n.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      }
    >
      <Paper id="case" className="relative px-9 pt-8 pb-8" tilt={0}>
        {/* manila tab */}
        <span aria-hidden className="absolute -top-5 left-8 h-6 w-44 rounded-t-[4px] bg-[#d9c79a]" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-flourish text-[15px] leading-tight text-ink/70 " suppressHydrationWarning>
              Case file · {timeAgo(kase.createdAt)} · {kase.inputMode === "voice" ? "spoken" : "written"}
            </p>
            <h1 className="mt-1 font-display text-[44px] leading-[0.9] font-extrabold uppercase">{kase.visitor.name}</h1>
            <p className="mt-1 font-type text-[14px] text-ink/70" title={kase.visitor.shared === false ? "Shown in full once you've both replied" : undefined}>{kase.visitor.email}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip tone={kase.recipientStatus}>{kase.recipientStatus === "new" ? "New" : kase.recipientStatus}</Chip>
              {kase.urgency === "high" && <Chip tone="waiting">Time-sensitive</Chip>}
              {notifiedBy.length > 0 && <Chip tone="live">Sent by {notifiedBy.join(", ")}</Chip>}
            </div>
          </div>
          <StampMark tone={passed ? "oxblood" : "ink"}>{passed ? "Granted" : kase.status === "declined" ? "Not today" : "Received"}</StampMark>
        </div>

        <section className="mt-7">
          <h2 className="font-flourish text-[15px] leading-tight text-ink/70 ">In brief</h2>
          <p className="mt-2 max-w-2xl font-serif text-[19px] leading-relaxed">{kase.summary}</p>
        </section>

        {kase.extracted && (
          <dl className="mt-6 grid gap-x-8 gap-y-4 border-y border-ink/15 py-5 sm:grid-cols-2">
            {[
              ["Who", kase.extracted.who],
              ["The ask", kase.extracted.ask],
              ["Why you", kase.extracted.whyThisPerson],
              ["Offers", kase.extracted.offered?.join("; ") || "—"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-flourish text-[15px] leading-tight text-ink/70 ">{k}</dt>
                <dd className="mt-1 font-type text-[15px] leading-6">{v || "—"}</dd>
              </div>
            ))}
            {kase.extracted.linksMentioned && kase.extracted.linksMentioned.length > 0 && (
              <div className="sm:col-span-2">
                <dt className="font-flourish text-[15px] leading-tight text-ink/70 ">Links mentioned</dt>
                <dd className="mt-1 font-type text-[14px]">
                  {kase.extracted.linksMentioned.join(", ")} <span className="text-ink/50">(not opened by the Keeper)</span>
                </dd>
              </div>
            )}
          </dl>
        )}

        {kase.challenge && (
          <section className="mt-6">
            <h2 className="font-flourish text-[15px] leading-tight text-ink/70 ">The Keeper&apos;s question</h2>
            <p className="mt-2 font-flourish text-[19px] leading-snug ">“{kase.challenge.question}”</p>
            <p className="mt-2 border-l-2 border-ink/25 pl-4 font-type text-[15px] leading-6">{kase.challenge.answer ?? "No answer given."}</p>
            {kase.proofUrl && (
              <p className="mt-3 font-type text-[13px] leading-5 text-ink/70">
                Proof they gave:{" "}
                <a href={kase.proofUrl} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
                  {kase.proofUrl}
                </a>{" "}
                <span className="text-ink/50">(not opened by the Keeper)</span>
              </p>
            )}
          </section>
        )}

        <section className="mt-6">
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            aria-expanded={showTranscript}
            className="font-type text-[13px] text-ink/70 underline underline-offset-4 hover:text-ink"
          >
            {showTranscript ? "Hide" : "Read"} everything they said
          </button>
          <AnimatePresence initial={false}>
            {showTranscript && (
              <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-3 overflow-hidden font-type text-[15px] leading-7 text-ink/80">
                {kase.transcript}
              </motion.p>
            )}
          </AnimatePresence>
        </section>

        {kase.thread.length > 0 && (
          <section className="mt-8 border-t border-ink/15 pt-5">
            <h2 className="font-flourish text-[15px] leading-tight text-ink/70 ">Correspondence</h2>
            <ol className="mt-3 space-y-3">
              {kase.thread.map((m) => (
                <li key={m.id} className={`max-w-[85%] rounded-[2px] px-4 py-3 ${m.author === "recipient" ? "ml-auto bg-ink text-paper" : "bg-[#e2d6b8]"}`}>
                  <p className="font-type text-[12px] tracking-[0.14em] uppercase opacity-60" suppressHydrationWarning>
                    {m.author === "recipient" ? "You" : m.author === "visitor" ? kase.visitor.name : "The Keeper"} · {timeAgo(m.at)}
                    {m.channel === "email" ? " · by email" : ""}
                  </p>
                  <p className="mt-1 font-serif text-[15px] leading-relaxed whitespace-pre-wrap">{m.body}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="mt-8 border-t border-ink/15 pt-5">
          <h2 className="font-display text-[22px] font-extrabold uppercase">Your reply</h2>
          <p className="font-serif text-[13px] text-ink/70 ">{kase.visitor.shared === false ? "Wicket delivers it by email and keeps both addresses private until you've both replied." : `Sent to ${kase.visitor.email} by email. Their reply comes back here.`}</p>
          <div className="mt-3 rounded-[2px] border border-ink/20 bg-[#f4ecda] px-4 py-2">
            <PaperArea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Write to ${kase.visitor.name.split(" ")[0]}…`} aria-label="Your reply" />
          </div>
          {error && <p role="alert" className="mt-2 font-serif text-[14px] text-oxblood ">{error}</p>}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-4">
              <PaperButton tone="ghost" onClick={() => act("defer")} disabled={!!busy}>
                {busy === "defer" ? "Deferring…" : "Defer"}
              </PaperButton>
              <PaperButton tone="ghost" onClick={() => act("decline")} disabled={!!busy}>
                {busy === "decline" ? "Declining…" : reply.trim() ? "Decline with this note" : "Decline"}
              </PaperButton>
            </div>
            <PaperButton onClick={() => act("respond")} disabled={!!busy || !reply.trim()}>
              {busy === "respond" ? "Sending…" : "Send reply"}
            </PaperButton>
          </div>
        </section>
      </Paper>
    </DeskShell>
  );
}
