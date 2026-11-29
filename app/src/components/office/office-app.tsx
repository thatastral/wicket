"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Chip, DeskNav, DeskShell, timeAgo } from "./desk-shell";
import { RulesEditor } from "./rules-editor";
import { Paper, PaperButton, PaperField, PaperHeading, PaperArea } from "@/components/visitor/paper";
import { LiveWords, RecorderBar } from "@/components/visitor/recorder";
import { useRecorder } from "@/lib/client/use-recorder";
import {
  office,
  OfficeError,
  SAMPLE_CASES,
  SAMPLE_OWNER,
  type CaseListItem,
  type Channels,
  type Criteria,
  type Owner,
} from "@/lib/client/office";
import { WicketMark } from "@/components/brand/wicket-mark";

type Tab = "tray" | "rules" | "channels" | "door";

export function OfficeApp() {
  const params = useSearchParams();
  const sample = params.get("sample") === "1";
  const tab = (params.get("tab") as Tab) ?? "tray";
  const [owner, setOwner] = useState<Owner | null | undefined>(() => (sample ? SAMPLE_OWNER : undefined));
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (sample) return;
    office
      .me()
      .then(setOwner)
      .catch((e) => {
        if (e instanceof OfficeError && e.status === 401) setOwner(null);
        else setLoadError(e instanceof Error ? e.message : "The office is locked tonight.");
      });
  }, [sample]);

  const q = (t: Tab) => `/office?tab=${t}${sample ? "&sample=1" : ""}`;

  if (loadError)
    return (
      <DeskShell>
        <Paper className="mx-auto mt-16 max-w-[520px] px-8 py-7">
          <PaperHeading kicker="The office is locked">We couldn&apos;t open your office</PaperHeading>
          <p className="font-serif text-[16px] text-ink/80">{loadError}</p>
          <div className="mt-5 flex justify-between">
            <Link href="/office?sample=1" className="font-type text-[13px] text-ink/70 underline underline-offset-4">
              See a sample office
            </Link>
            <PaperButton onClick={() => location.reload()}>Try again</PaperButton>
          </div>
        </Paper>
      </DeskShell>
    );

  if (owner === undefined)
    return (
      <DeskShell>
        <p className="mt-24 text-center font-flourish text-[18px] text-paper/75 ">Unlocking the office…</p>
      </DeskShell>
    );

  if (owner === null || !owner.criteriaApproved || !owner.published) {
    return <Setup owner={owner} onOwner={setOwner} sample={sample} />;
  }

  return (
    <DeskShell
      nav={
        <DeskNav
          current={q(tab)}
          items={[
            { href: q("tray"), label: "Inbox tray" },
            { href: q("rules"), label: "House rules" },
            { href: q("channels"), label: "Send word" },
            { href: q("door"), label: "Your door" },
          ]}
        />
      }
      aside={<DoorCard owner={owner} />}
    >
      {tab === "tray" && <Tray sample={sample} />}
      {tab === "rules" && <RulesPanel owner={owner} onOwner={setOwner} sample={sample} />}
      {tab === "channels" && <ChannelsPanel owner={owner} onOwner={setOwner} sample={sample} />}
      {tab === "door" && <DoorPanel owner={owner} onOwner={setOwner} sample={sample} />}
    </DeskShell>
  );
}

// ---------------------------------------------------------------------------------------
// Setup: four steps, each one sheet of paper

const STEPS = ["Your office", "House rules", "Send word", "Open the door"] as const;

function Setup({ owner, onOwner, sample }: { owner: Owner | null; onOwner: (o: Owner) => void; sample: boolean }) {
  const derived = !owner ? 0 : !owner.criteriaApproved ? 1 : 2;
  const [picked, setStep] = useState(derived);
  // Never show a step earlier than the owner's saved progress.
  const step = Math.max(picked, derived);

  return (
    <DeskShell>
      <div className="mx-auto max-w-[860px]">
        <ol className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-2" aria-label="Setup">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-2" aria-current={i === step ? "step" : undefined}>
              <span
                className={`grid size-7 place-items-center rounded-full border font-display text-[15px] font-extrabold ${
                  i < step ? "border-lamp bg-lamp text-ink" : i === step ? "border-lamp text-lamp" : "border-paper/25 text-paper/35"
                }`}
              >
                {i < step ? "✓" : ["I", "II", "III", "IV"][i]}
              </span>
              <span className={`font-display text-[17px] font-semibold tracking-[0.06em] uppercase ${i === step ? "text-paper" : "text-paper/40"}`}>{s}</span>
            </li>
          ))}
        </ol>
        <AnimatePresence mode="wait">
          {step === 0 && <OpenOffice key="open" onDone={(o) => (onOwner(o), setStep(1))} />}
          {step === 1 && owner && <RulesStep key="rules" owner={owner} onDone={(o) => (onOwner(o), setStep(2))} sample={sample} />}
          {step === 2 && owner && <ChannelsStep key="channels" owner={owner} onOwner={onOwner} sample={sample} onDone={() => setStep(3)} />}
          {step === 3 && owner && <PublishStep key="publish" owner={owner} onOwner={onOwner} sample={sample} />}
        </AnimatePresence>
      </div>
    </DeskShell>
  );
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

function OpenOffice({ onDone }: { onDone: (o: Owner) => void }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const door = slugTouched ? slug : slugify(name);

  return (
    <Paper id="open" className="px-9 pt-8 pb-7" tilt={-0.4}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          setError(null);
          try {
            const r = await office.create({
              displayName: String(f.get("displayName")).trim(),
              title: String(f.get("title") ?? "").trim() || undefined,
              email: String(f.get("email")).trim(),
              slug: door,
            });
            onDone(r.recipient);
          } catch (err) {
            setError(err instanceof Error ? err.message : "That didn't work. Try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <PaperHeading kicker="Step one">Open your office</PaperHeading>
        <p className="mb-6 max-w-lg font-serif text-[16px] leading-relaxed text-ink/75">
          You&apos;ll get a door people can knock on, and a Keeper who listens to every visitor before they reach you.
        </p>
        <div className="grid gap-6 sm:grid-cols-2">
          <PaperField id="displayName" name="displayName" label="Name on the door" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <PaperField id="title" name="title" label="Title (optional)" maxLength={120} placeholder="Founder, Halloway & Co." />
          <PaperField id="email" name="email" type="email" label="Your email" required hint="Where stamped cases and your office key are sent." />
          <label className="block">
            <span className="font-type text-[12px] tracking-[0.2em] text-ink/70 uppercase">Your door&apos;s address</span>
            <span className="mt-1 flex items-baseline border-b border-ink/40 font-type text-[18px] focus-within:border-ink">
              <span className="text-ink/45">/w/</span>
              <input
                value={door}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                required
                minLength={3}
                className="min-w-0 flex-1 border-0 bg-transparent px-0 py-1.5 focus:ring-0 focus:outline-none"
                aria-label="Door address"
              />
            </span>
          </label>
        </div>
        {error && (
          <p role="alert" className="mt-4 font-serif text-[14px] text-oxblood ">
            {error}
          </p>
        )}
        <div className="mt-7 flex justify-end">
          <PaperButton type="submit" disabled={busy || door.length < 3}>
            {busy ? "Opening…" : "Open the office"}
          </PaperButton>
        </div>
      </form>
    </Paper>
  );
}

const EMPTY_RULES: Criteria = { wants: [], avoids: [], mustInclude: [], challengeStyle: "Ask one short, specific question.", bar: "balanced" };

function RulesStep({ owner, onDone, sample }: { owner: Owner; onDone: (o: Owner) => void; sample: boolean }) {
  const rec = useRecorder();
  const [criteria, setCriteria] = useState<Criteria | null>(owner.criteria);
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"draft" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const draft = async () => {
    setBusy("draft");
    setError(null);
    try {
      const r = writing ? await office.draftFromText(text) : await office.draftFromVoice(rec.blob!);
      setCriteria(r.criteria);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The Keeper couldn't take that down. Try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <motion.div key="rules" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {!criteria ? (
        <Paper id="dictate" ruled className="pt-8 pr-9 pb-7 pl-16" tilt={0.3}>
          <PaperHeading kicker="Step two · dictation">Tell the Keeper who gets in</PaperHeading>
          <p className="mb-3 max-w-lg font-serif text-[15px] leading-relaxed text-ink/70">
            Talk the way you&apos;d brief an assistant: what you want to hear about, what you never want to hear about, and what every visitor must tell you. He&apos;ll turn it into rules you can edit.
          </p>
          {writing ? (
            <PaperArea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="I want to hear from… I don't want… Everyone should tell me…" autoFocus />
          ) : (
            <LiveWords heard={rec.heard} interim={rec.interim} placeholder={rec.state === "done" ? "Recorded. Ready for the Keeper." : "Press record and start talking."} />
          )}
          {error && <p role="alert" className="mt-2 font-serif text-[14px] text-oxblood ">{error}</p>}
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-ink/15 pt-4">
            {writing ? (
              <button type="button" onClick={() => setWriting(false)} className="font-type text-[13px] text-ink/70 underline underline-offset-4">
                Dictate instead
              </button>
            ) : (
              <RecorderBar rec={rec} idleLabel="Dictate" onWrite={() => (rec.stop(), setWriting(true))} />
            )}
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => setCriteria(EMPTY_RULES)} className="font-type text-[13px] text-ink/70 underline underline-offset-4">
                Write the rules myself
              </button>
              {(writing ? text.trim().length > 10 : rec.state === "done") && (
                <PaperButton onClick={draft} disabled={busy === "draft" || sample}>
                  {busy === "draft" ? "The Keeper is writing…" : "Draft my rules"}
                </PaperButton>
              )}
            </div>
          </div>
        </Paper>
      ) : (
        <div>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-flourish text-[17px] leading-tight text-paper/75 ">Step two · your house rules</p>
              <h2 className="font-display text-[36px] leading-none font-extrabold uppercase">Check his notes</h2>
              <p className="mt-2 max-w-md font-serif text-[15px] text-paper/65 ">Edit anything. The Keeper follows these, not his own taste.</p>
            </div>
            <button type="button" onClick={() => setCriteria(null)} className="font-type text-[13px] text-paper/60 underline underline-offset-4 hover:text-paper">
              Dictate again
            </button>
          </div>
          <RulesEditor value={criteria} onChange={setCriteria} />
          {error && <p role="alert" className="mt-3 font-serif text-[14px] text-[#ff9b8a] ">{error}</p>}
          <div className="mt-7 flex justify-end">
            <PaperButton
              tone="lamp"
              disabled={busy === "save" || criteria.wants.length === 0}
              onClick={async () => {
                if (sample) return onDone({ ...owner, criteria, criteriaApproved: true });
                setBusy("save");
                setError(null);
                try {
                  onDone(await office.saveCriteria(criteria, true));
                } catch (e) {
                  setError(e instanceof Error ? e.message : "Couldn't save the rules.");
                } finally {
                  setBusy(null);
                }
              }}
            >
              {busy === "save" ? "Saving…" : "Approve these rules"}
            </PaperButton>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function useChannels(sample: boolean, owner: Owner) {
  const sampleCh: Channels = {
    email: { address: owner.email, ready: true },
    telegram: { available: true, connected: owner.telegramConnected, link: "https://t.me/WicketKeeperBot?start=sample" },
  };
  const [liveCh, setCh] = useState<Channels | null>(null);
  const ch = sample ? sampleCh : liveCh;
  const load = useCallback(async () => {
    if (sample) return;
    const next = await office.channels().catch(() => null);
    setCh(next);
  }, [sample]);
  useEffect(() => {
    if (sample) return;
    let alive = true;
    office
      .channels()
      .catch(() => null)
      .then((next) => alive && setCh(next));
    return () => {
      alive = false;
    };
  }, [sample]);
  // While Telegram is waiting, check every few seconds so it flips to connected on its own.
  useEffect(() => {
    if (!ch?.telegram.available || ch.telegram.connected || sample) return;
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [ch, load, sample]);
  return { ch, reload: load };
}

function ChannelRows({ owner, sample }: { owner: Owner; onOwner?: (o: Owner) => void; sample: boolean }) {
  const { ch } = useChannels(sample, owner);
  if (!ch) return <p className="font-type text-[13px] text-ink/50">Checking the wires…</p>;
  return (
    <ul className="divide-y divide-ink/15">
      <Row title="Email" detail={ch.email.address} status={ch.email.ready ? <Chip tone="live">Connected</Chip> : <Chip tone="off">Not set up on the server</Chip>}>
        <p className="font-serif text-[13px] text-ink/70 ">Every stamped case, from Wicket Keeper, with a short summary and a button to the case.</p>
        <details className="mt-3 group">
          <summary className="flex min-h-11 cursor-pointer items-center font-type text-[13px] text-ink/80 underline decoration-ink/30 underline-offset-4 hover:text-ink">
            Make it stand out in Gmail
          </summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 font-serif text-[13px] leading-relaxed text-ink/75">
            <li>
              <a href="/wicket-gmail-filter.xml" download className="text-ink underline underline-offset-2">Download the Wicket filter</a>.
            </li>
            <li>In Gmail: Settings → See all settings → Filters and Blocked Addresses → Import filters.</li>
            <li>Choose the file, then Create filters.</li>
          </ol>
          <p className="mt-2 font-serif text-[13px] text-ink/65 ">
            Wicket mail is then starred, marked important (so your phone buzzes even on high-priority-only), kept out of spam and pinned to Primary.
          </p>
        </details>
      </Row>
      <Row
        title="Telegram"
        detail="A message the moment a case is stamped."
        status={!ch.telegram.available ? <Chip tone="off">Bot not set up</Chip> : ch.telegram.connected ? <Chip tone="live">Connected</Chip> : <Chip tone="waiting">Waiting for you</Chip>}
      >
        {ch.telegram.available && !ch.telegram.connected && ch.telegram.link && (
          <div className="flex flex-wrap items-center gap-3">
            <a href={ch.telegram.link} target="_blank" rel="noreferrer" className="rounded-[3px] bg-ink px-4 py-2 font-display text-[17px] font-extrabold tracking-[0.05em] text-paper uppercase hover:bg-ink/85">
              Open Telegram
            </a>
            <span className="font-serif text-[13px] text-ink/70 ">Press Start in the bot. This page updates on its own.</span>
          </div>
        )}
      </Row>
    </ul>
  );
}

function Row({ title, detail, status, children }: { title: string; detail: string; status: React.ReactNode; children?: React.ReactNode }) {
  return (
    <li className="grid gap-3 py-4 sm:grid-cols-[180px_1fr]">
      <div>
        <p className="font-display text-[22px] leading-none font-extrabold uppercase">{title}</p>
        <div className="mt-2">{status}</div>
      </div>
      <div className="space-y-2">
        <p className="font-type text-[14px] text-ink/80">{detail}</p>
        {children}
      </div>
    </li>
  );
}

function ChannelsStep({ owner, onOwner, sample, onDone }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean; onDone: () => void }) {
  return (
    <Paper id="channels" className="px-9 pt-8 pb-7" tilt={-0.3}>
      <PaperHeading kicker="Step three">Where should the Keeper send word?</PaperHeading>
      <ChannelRows owner={owner} onOwner={onOwner} sample={sample} />
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-ink/15 pt-4">
        <p className="max-w-sm font-serif text-[13px] text-ink/70 ">You can change these any time from your office.</p>
        <PaperButton onClick={onDone}>Continue</PaperButton>
      </div>
    </Paper>
  );
}

function PublishStep({ owner, onOwner, sample }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <Paper id="publish" className="px-9 pt-8 pb-7" tilt={0.4}>
      <PaperHeading kicker="Step four">Open the door</PaperHeading>
      <Nameplate owner={owner} />
      <p className="mt-5 max-w-lg font-serif text-[15px] leading-relaxed text-ink/75">
        Once it&apos;s open, anyone with the link can knock. Put it where people usually find you: your bio, your email signature, your site&apos;s contact page.
      </p>
      {error && <p role="alert" className="mt-3 font-serif text-[14px] text-oxblood ">{error}</p>}
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-ink/15 pt-4">
        <Link href={`/w/${owner.slug}`} target="_blank" className="font-type text-[13px] text-ink/70 underline underline-offset-4">
          Preview the door
        </Link>
        <PaperButton
          disabled={busy}
          onClick={async () => {
            if (sample) return onOwner({ ...owner, published: true });
            setBusy(true);
            setError(null);
            try {
              onOwner((await office.publish(true)).recipient);
              router.replace("/office?tab=door");
            } catch (e) {
              setError(e instanceof Error ? e.message : "The door wouldn't open.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Opening…" : "Open the door"}
        </PaperButton>
      </div>
    </Paper>
  );
}

function Nameplate({ owner }: { owner: Owner }) {
  return (
    <div className="inline-flex items-center gap-4 rounded-[3px] border border-[#5e4521] bg-[linear-gradient(160deg,#d9b06a,#a5803e_45%,#7c5c27)] px-6 py-3 text-[#2b1d0d] shadow-[inset_0_1px_0_rgba(255,240,200,.6),0_10px_24px_-10px_rgba(0,0,0,.8)]">
      <WicketMark className="h-9 w-auto text-[#2b1d0d]" glow={false} />
      <div>
        <p className="font-display text-[28px] leading-none font-extrabold tracking-[0.04em] uppercase">{owner.displayName}</p>
        {owner.title && <p className="mt-1 font-type text-[13px]">{owner.title}</p>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// The inbox tray

const VIEWS = [
  { id: "pile", label: "The pile", hint: "Stamped for you" },
  { id: "turned-away", label: "Turned away", hint: "Kept on file" },
  { id: "in-progress", label: "At the door", hint: "Still with the Keeper" },
  { id: "all", label: "Everything", hint: "" },
] as const;

function Tray({ sample }: { sample: boolean }) {
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("pile");
  const [liveData, setData] = useState<{ submissions: CaseListItem[]; counts: Record<string, number> } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sampleData = useMemo(() => {
    const list: CaseListItem[] = SAMPLE_CASES.map((c) => ({
      id: c.id,
      visitorName: c.visitor.name,
      status: c.status,
      recipientStatus: c.recipientStatus,
      summary: c.summary,
      urgency: c.urgency,
      score: c.verdict?.score ?? null,
      createdAt: c.createdAt,
    }));
    return list;
  }, []);

  const pick = (s: CaseListItem) =>
    view === "pile" ? ["surfaced", "failed"].includes(s.status) : view === "turned-away" ? s.status === "declined" : view === "all";
  const data = sample ? { submissions: sampleData.filter(pick), counts: { surfaced: 2, declined: 1 } } : liveData;

  useEffect(() => {
    if (sample) return;
    let alive = true;
    office
      .cases(view)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e instanceof Error ? e.message : "Couldn't open the tray."));
    return () => {
      alive = false;
    };
  }, [view, sample]);

  const counts = data?.counts ?? {};
  const countFor = (id: string) =>
    id === "pile"
      ? (counts.surfaced ?? 0) + (counts.failed ?? 0)
      : id === "turned-away"
        ? counts.declined ?? 0
        : id === "in-progress"
          ? ["received", "transcribing", "evaluating", "challenge", "deliberating", "needs_text"].reduce((a, k) => a + (counts[k] ?? 0), 0)
          : Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-flourish text-[17px] leading-tight text-paper/75 ">Inbox tray</p>
          <h1 className="font-display text-[44px] leading-none font-extrabold uppercase">Tonight&apos;s pile</h1>
        </div>
        <div role="tablist" aria-label="Filter cases" className="flex flex-wrap gap-1 rounded-[3px] bg-black/40 p-1">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              role="tab"
              aria-selected={view === v.id}
              onClick={() => {
                if (!sample) setData(null);
                setView(v.id);
              }}
              className={`min-h-11 rounded-[2px] px-3 py-1.5 font-type text-[13px] transition-colors ${view === v.id ? "bg-paper text-ink" : "text-paper/65 hover:text-paper"}`}
            >
              {v.label} <span className="opacity-55 tabular-nums">{countFor(v.id)}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <p className="font-serif text-[15px] text-[#ff9b8a] ">{error}</p>}
      {!data && !error && <p className="font-type text-[12px] tracking-[0.2em] text-paper/65 uppercase">Sorting the tray…</p>}
      {data && data.submissions.length === 0 && (
        <div className="mt-10 max-w-md">
          <p className="font-display text-[26px] font-extrabold uppercase">Nothing here yet</p>
          <p className="mt-2 font-serif text-[15px] text-paper/65 ">
            {view === "pile" ? "When the Keeper stamps a case, it lands here and you're notified." : "Nothing in this pile. Every case is kept, so check the other piles."}
          </p>
        </div>
      )}

      <ul className="grid gap-4">
        <AnimatePresence initial={false}>
          {data?.submissions.map((s, i) => (
            <motion.li key={s.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }} exit={{ opacity: 0 }}>
              <Link
                href={`/review/${s.id}${sample ? "?sample=1" : ""}`}
                className="group block rounded-[2px] bg-paper p-5 text-ink shadow-[0_16px_36px_-18px_rgba(0,0,0,.95)] transition-transform duration-200 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-0.5 hover:rotate-[-0.3deg] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lamp"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <p className="font-display text-[22px] leading-none font-extrabold uppercase">{s.visitorName}</p>
                    {s.status === "declined" ? (
                      <Chip tone="declined">Didn&apos;t pass</Chip>
                    ) : s.status === "failed" ? (
                      <Chip tone="held">Unjudged</Chip>
                    ) : (
                      <Chip tone={s.recipientStatus}>{s.recipientStatus === "new" ? "New" : s.recipientStatus}</Chip>
                    )}
                    {s.urgency === "high" && s.status !== "declined" && <Chip tone="waiting">Time-sensitive</Chip>}
                  </div>
                  <p className="font-type text-[13px] text-ink/65" suppressHydrationWarning>{timeAgo(s.createdAt)}</p>
                </div>
                <p className="mt-2 font-serif text-[15px] leading-relaxed text-ink/80">{s.summary ?? "Still with the Keeper."}</p>
                <p className="mt-3 font-type text-[13px] text-ink/50 group-hover:text-ink">Open the case file →</p>
              </Link>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

const noSubscribe = () => () => {};
/** The site origin, read after hydration so server and client render the same first frame. */
const useOrigin = () => useSyncExternalStore(noSubscribe, () => location.origin, () => "");

/** The door's address with Copy (and Share where the phone offers it). Shown on every screen size. */
function DoorLink({ owner }: { owner: Owner }) {
  const url = `${useOrigin()}/w/${owner.slug}`;
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(noSubscribe, () => typeof navigator.share === "function", () => false);
  return (
    <div className="mt-5">
      <p className="font-type text-[12px] tracking-[0.16em] text-ink/60 uppercase">Your door&apos;s link</p>
      <div className="mt-2 flex flex-wrap items-center gap-3 border-b border-ink/30 pb-2">
        <a href={url} target="_blank" rel="noreferrer" className="min-w-0 basis-full font-type text-[16px] break-all text-ink underline decoration-ink/30 underline-offset-4 sm:basis-auto sm:flex-1 sm:truncate">
          {url.replace(/^https?:\/\//, "")}
        </a>
        <button
          type="button"
          onClick={async () => {
            const ok = await navigator.clipboard.writeText(url).then(() => true, () => false);
            if (!ok) return;
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          }}
          className="shrink-0 rounded-[3px] bg-ink px-4 py-2 font-display text-[16px] font-extrabold tracking-[0.05em] text-paper uppercase hover:bg-ink/85"
          aria-live="polite"
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        {canShare && (
          <button
            type="button"
            onClick={() => navigator.share({ title: `The door of ${owner.displayName}`, url }).catch(() => {})}
            className="shrink-0 rounded-[3px] border border-ink/40 px-4 py-2 font-display text-[16px] font-extrabold tracking-[0.05em] text-ink uppercase hover:border-ink"
          >
            Share
          </button>
        )}
      </div>
    </div>
  );
}

function DoorCard({ owner }: { owner: Owner }) {
  const url = `${useOrigin()}/w/${owner.slug}`;
  const [copied, setCopied] = useState(false);
  return (
    <div className="sticky top-6 rounded-[2px] bg-black/45 p-5 backdrop-blur-[2px]">
      <p className="font-flourish text-[17px] leading-tight text-paper/75 ">Your door</p>
      <p className="mt-1 font-display text-[24px] leading-none font-extrabold uppercase">{owner.displayName}</p>
      <div className="mt-3 flex items-center gap-2 rounded-[2px] border border-paper/15 px-3 py-2">
        <span className="min-w-0 flex-1 truncate font-type text-[13px] text-paper/80">{url.replace(/^https?:\/\//, "")}</span>
        <button
          type="button"
          onClick={async () => {
            const ok = await navigator.clipboard.writeText(url).then(() => true, () => false);
            if (!ok) return; // the link stays visible beside the button to copy by hand
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          }}
          className="shrink-0 font-type text-[12px] text-lamp underline underline-offset-4"
          aria-live="polite"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <Link href={`/w/${owner.slug}`} target="_blank" className="mt-3 inline-block font-type text-[13px] text-paper/65 underline underline-offset-4 hover:text-paper">
        Knock on it yourself
      </Link>
    </div>
  );
}

function RulesPanel({ owner, onOwner, sample }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean }) {
  const [c, setC] = useState<Criteria>(owner.criteria ?? EMPTY_RULES);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  return (
    <div>
      <div className="mb-5">
        <p className="font-flourish text-[17px] leading-tight text-paper/75 ">House rules</p>
        <h1 className="font-display text-[44px] leading-none font-extrabold uppercase">Who gets in</h1>
      </div>
      <RulesEditor value={c} onChange={(v) => (setC(v), setSaved("idle"))} />
      <div className="mt-6 flex items-center justify-end gap-4">
        {saved === "saved" && <span className="font-type text-[13px] text-paper/60">Saved. The Keeper uses these from the next knock.</span>}
        {saved === "error" && <span role="alert" className="font-type text-[13px] text-[#f0a08f]">Couldn&apos;t save. Check your connection and try again.</span>}
        <PaperButton
          tone="lamp"
          disabled={saved === "saving" || c.wants.length === 0}
          onClick={async () => {
            setSaved("saving");
            try {
              if (!sample) onOwner(await office.saveCriteria(c, true));
              setSaved("saved");
            } catch {
              setSaved("error");
            }
          }}
        >
          {saved === "saving" ? "Saving…" : "Save rules"}
        </PaperButton>
      </div>
    </div>
  );
}

function ChannelsPanel({ owner, onOwner, sample }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean }) {
  return (
    <div>
      <div className="mb-5">
        <p className="font-flourish text-[17px] leading-tight text-paper/75 ">Send word</p>
        <h1 className="font-display text-[44px] leading-none font-extrabold uppercase">How you hear about it</h1>
      </div>
      <Paper className="px-8 py-6" tilt={0}>
        <ChannelRows owner={owner} onOwner={onOwner} sample={sample} />
      </Paper>
    </div>
  );
}

function DoorPanel({ owner, onOwner, sample }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean }) {
  const [err, setErr] = useState<string | null>(null);
  return (
    <div>
      <div className="mb-5">
        <p className="font-flourish text-[17px] leading-tight text-paper/75 ">Your door</p>
        <h1 className="font-display text-[44px] leading-none font-extrabold uppercase">It&apos;s open</h1>
      </div>
      <Paper className="px-8 py-7" tilt={0}>
        <Nameplate owner={owner} />
        <DoorLink owner={owner} />
        <p className="mt-5 max-w-lg font-serif text-[15px] leading-relaxed text-ink/75">
          Share the link anywhere people try to reach you. Close the door to stop new knocks; nothing already filed is lost.
        </p>
        <div className="mt-5 flex justify-end">
          <PaperButton
            tone="ghost"
            onClick={async () => {
              if (sample) return;
              setErr(null);
              try {
                onOwner((await office.publish(false)).recipient);
              } catch {
                setErr("Couldn't close the door. Try again in a moment.");
              }
            }}
          >
            Close the door for now
          </PaperButton>
        </div>
        {err && <p role="alert" className="mt-2 text-right font-serif text-[13px] text-oxblood ">{err}</p>}
      </Paper>
    </div>
  );
}
