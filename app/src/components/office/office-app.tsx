"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type InputHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Chip, DeskNav, DeskShell, Label, PageHead, PanelBanner, RulingTag, UrgentTag, springIn, timeAgo } from "./desk-shell";
import { RulesEditor } from "./rules-editor";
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
import { WicketAppIcon } from "@/components/brand/wicket-mark";
import { Icon, type IconName } from "@/components/game/icon";
import { GameButton, GameTag, IconTile, ResourcePill } from "@/components/game/kit";

type Tab = "tray" | "rules" | "channels" | "door";

const enter = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: springIn };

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
        <motion.div {...enter} className="panel-game relative mx-auto mt-12 max-w-[520px] p-6 pt-8 sm:p-8">
          <PanelBanner tone="ember" icon="padlock">The office is locked</PanelBanner>
          <h1 className="title-game-sm text-[28px] text-cream">We couldn&apos;t open your office</h1>
          <p className="mt-2 text-[16px] leading-relaxed text-cream/75">{loadError}</p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Link href="/office?sample=1" className="inline-flex min-h-11 items-center text-[15px] font-semibold text-jade-hi underline decoration-jade-hi/40 underline-offset-4">
              See a sample office
            </Link>
            <GameButton icon="ui-arrow-right" className="text-[20px]!" onClick={() => location.reload()}>
              Try again
            </GameButton>
          </div>
        </motion.div>
      </DeskShell>
    );

  if (owner === undefined)
    return (
      <DeskShell>
        <div className="mt-24 flex flex-col items-center gap-4" role="status">
          <IconTile icon="door" tone="gold" className="size-16 motion-safe:animate-pulse" />
          <p className="font-game text-[20px] text-cream/80">Opening your office…</p>
        </div>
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
            { href: q("tray"), label: "Inbox", icon: "ui-tray" },
            { href: q("rules"), label: "House rules", icon: "scroll-unfurled" },
            { href: q("channels"), label: "Alerts", icon: "ui-bell" },
            { href: q("door"), label: "Your door", icon: "door" },
          ]}
        />
      }
      aside={tab === "door" ? undefined : <DoorCard owner={owner} />}
    >
      <AnimatePresence mode="wait">
        <motion.div key={tab} {...enter}>
          {tab === "tray" && <Tray sample={sample} />}
          {tab === "rules" && <RulesPanel owner={owner} onOwner={setOwner} sample={sample} />}
          {tab === "channels" && <ChannelsPanel owner={owner} onOwner={setOwner} sample={sample} />}
          {tab === "door" && <DoorPanel owner={owner} onOwner={setOwner} sample={sample} />}
        </motion.div>
      </AnimatePresence>
    </DeskShell>
  );
}

// ---------------------------------------------------------------------------------------
// Setup: four steps, shown as a quest tracker

const STEPS: { label: string; icon: IconName }[] = [
  { label: "Name your door", icon: "door" },
  { label: "House rules", icon: "scroll-unfurled" },
  { label: "Alerts", icon: "paper-plane" },
  { label: "Open the door", icon: "door-ring-handle" },
];

function StepTracker({ step }: { step: number }) {
  return (
    <ol className="mb-8 grid grid-cols-4 gap-2 sm:gap-3" aria-label="Setup">
      {STEPS.map((s, i) => {
        const done = i < step;
        const now = i === step;
        return (
          <li key={s.label} className="relative flex flex-col items-center gap-2 text-center" aria-current={now ? "step" : undefined}>
            {i > 0 && (
              <span aria-hidden className={`absolute top-[26px] right-[calc(50%+30px)] left-[calc(-50%+30px)] h-[5px] rounded-full border-2 border-line sm:top-[30px] sm:right-[calc(50%+34px)] sm:left-[calc(-50%+34px)] ${i <= step ? "bg-jade" : "bg-[#2a231e]"}`} />
            )}
            <span className={`relative rounded-[15px] transition-[filter,opacity] duration-300 ${now ? "outline-3 outline-offset-3 outline-jade" : ""} ${!done && !now ? "opacity-45 grayscale" : ""}`}>
              <IconTile icon={s.icon} tone={done ? "jade" : now ? "gold" : "jade"} className="size-[52px] sm:size-[60px]" />
              {done && (
                <span className="absolute -right-2 -bottom-2 grid size-6 place-items-center rounded-full border-[2.5px] border-line bg-jade text-jade-ink">
                  <Icon name="ui-check" className="size-3.5" />
                </span>
              )}
            </span>
            <span className={`font-game text-[12px] leading-tight sm:text-[16px] ${now ? "text-cream" : done ? "text-jade-hi" : "text-cream/45"}`}>
              <span className="sr-only">{done ? "Done: " : now ? "Now: " : "Next: "}</span>
              {s.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Setup({ owner, onOwner, sample }: { owner: Owner | null; onOwner: (o: Owner) => void; sample: boolean }) {
  const derived = !owner ? 0 : !owner.criteriaApproved ? 1 : 2;
  const [picked, setStep] = useState(derived);
  // Never show a step earlier than the owner's saved progress.
  const step = Math.max(picked, derived);

  return (
    <DeskShell>
      <div className="mx-auto max-w-[880px]">
        <StepTracker step={step} />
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

/** A labelled game field. */
function Field({ id, label, hint, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: string }) {
  return (
    <label htmlFor={id} className={`block ${className}`}>
      <span className="font-game text-[16px] text-cream">{label}</span>
      <input id={id} {...rest} className="field-game mt-1.5 px-4" aria-describedby={hint ? `${id}-hint` : undefined} />
      {hint && (
        <span id={`${id}-hint`} className="mt-1.5 block text-[13px] leading-snug text-cream/60">
          {hint}
        </span>
      )}
    </label>
  );
}

function StepPanel({ banner, icon, title, lead, children }: { banner: string; icon: IconName; title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <motion.section {...enter} className="panel-game relative p-5 pt-8 sm:p-8 sm:pt-9">
      <PanelBanner icon={icon}>{banner}</PanelBanner>
      <h1 className="title-game text-[34px] text-cream sm:text-[44px]">{title}</h1>
      {lead && <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-cream/75">{lead}</p>}
      <div className="mt-6">{children}</div>
    </motion.section>
  );
}

function ErrorLine({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-4 flex items-start gap-2 text-[14px] font-semibold text-[#ff9b8a]">
      <Icon name="ui-warning" className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}

const textLink = "inline-flex min-h-11 items-center text-[15px] font-semibold text-cream/70 underline decoration-cream/30 underline-offset-4 transition-colors hover:text-cream";

function OpenOffice({ onDone }: { onDone: (o: Owner) => void }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const door = slugTouched ? slug : slugify(name);

  return (
    <StepPanel banner="Step 1 of 4" icon="door" title="Name your door" lead="You get a door people can knock on, and a Keeper who listens to every visitor before they reach you.">
      <form
        id="open"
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
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="displayName" name="displayName" label="Name on the door" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} autoFocus autoComplete="name" />
          <Field id="title" name="title" label="Title (optional)" maxLength={120} placeholder="Founder, Halloway & Co." />
          <Field id="email" name="email" type="email" label="Your email" required autoComplete="email" hint="Where granted cases and your office key are sent." />
          <label className="block">
            <span className="font-game text-[16px] text-cream">Your door&apos;s address</span>
            <span className="field-game mt-1.5 flex items-center px-4 focus-within:shadow-[inset_0_3px_0_rgba(0,0,0,.6),0_0_0_3px_rgba(255,210,90,.7)]!">
              <span className="text-cream/45">/w/</span>
              <input
                value={door}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                required
                minLength={3}
                className="min-h-[46px] min-w-0 flex-1 border-0 bg-transparent px-0 font-semibold focus:ring-0 focus:outline-none"
                aria-label="Door address"
              />
            </span>
          </label>
        </div>
        {error && <ErrorLine>{error}</ErrorLine>}
        <div className="mt-7 flex justify-end">
          <GameButton type="submit" icon="door" disabled={busy || door.length < 3} className="w-full sm:w-auto">
            {busy ? "Opening…" : "Open the office"}
          </GameButton>
        </div>
      </form>
    </StepPanel>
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
    <motion.div key="rules" {...enter}>
      {!criteria ? (
        <StepPanel
          banner="Step 2 of 4"
          icon="scroll-unfurled"
          title="Tell the Keeper who gets in"
          lead="Talk the way you'd brief an assistant: what you want to hear about, what you never want to hear about, and what every visitor must tell you. He turns it into rules you can edit."
        >
          <div id="dictate">
            {writing ? (
              <textarea
                rows={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="I want to hear from… I don't want… Everyone should tell me…"
                aria-label="Your rules, written"
                autoFocus
                className="field-game block resize-y px-4 py-3 leading-relaxed"
              />
            ) : (
              <div className="rounded-[16px] border-[3px] border-line bg-[linear-gradient(180deg,#fff6e1,#efe1c2)] p-4 text-ink shadow-[inset_0_2px_0_rgba(255,255,255,.7),0_4px_0_rgba(0,0,0,.5)] sm:p-5">
                <LiveWords heard={rec.heard} interim={rec.interim} placeholder={rec.state === "done" ? "Recorded. Ready for the Keeper." : "Press Dictate and start talking."} />
                <div className="mt-4 border-t-2 border-dashed border-ink/15 pt-4">
                  <RecorderBar rec={rec} idleLabel="Dictate" onWrite={() => (rec.stop(), setWriting(true))} />
                </div>
              </div>
            )}
            {error && <ErrorLine>{error}</ErrorLine>}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
              <div className="flex flex-wrap gap-x-5">
                {writing && (
                  <button type="button" onClick={() => setWriting(false)} className={textLink}>
                    Dictate instead
                  </button>
                )}
                <button type="button" onClick={() => setCriteria(EMPTY_RULES)} className={textLink}>
                  Write the rules myself
                </button>
              </div>
              {(writing ? text.trim().length > 10 : rec.state === "done") && (
                <GameButton icon="quill-ink" onClick={draft} disabled={busy === "draft" || sample} className="w-full sm:w-auto">
                  {busy === "draft" ? "The Keeper is writing…" : "Draft my rules"}
                </GameButton>
              )}
            </div>
          </div>
        </StepPanel>
      ) : (
        <div>
          <PageHead kicker="Step 2 of 4 · your house rules" title="Check his notes">
            <button type="button" onClick={() => setCriteria(null)} className={textLink}>
              Dictate again
            </button>
          </PageHead>
          <p className="-mt-3 mb-6 max-w-md text-[15px] text-cream/70">Edit anything. The Keeper follows these, not his own taste.</p>
          <RulesEditor value={criteria} onChange={setCriteria} />
          {error && <ErrorLine>{error}</ErrorLine>}
          <div className="mt-8 flex justify-end">
            <GameButton
              icon="checked-shield"
              className="w-full sm:w-auto"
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
            </GameButton>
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
  if (!ch)
    return (
      <p role="status" className="font-game text-[16px] text-cream/60">
        Checking connections…
      </p>
    );
  return (
    <ul className="grid gap-4">
      <Row icon="envelope" tone="gold" title="Email" detail={ch.email.address} status={ch.email.ready ? <Chip tone="live">Connected</Chip> : <Chip tone="off">Not set up on the server</Chip>}>
        <p className="text-[14px] leading-relaxed text-cream/70">Every granted case, from Wicket Keeper, with a short summary and a button to the case.</p>
        <details className="group mt-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[14px] font-semibold text-jade-hi [&::-webkit-details-marker]:hidden">
            <Icon name="ui-arrow-right" className="size-4 transition-transform duration-200 group-open:rotate-90" />
            Make it stand out in Gmail
          </summary>
          <ol className="mt-1 list-decimal space-y-1 pl-6 text-[14px] leading-relaxed text-cream/75">
            <li>
              <a href="/wicket-gmail-filter.xml" download className="font-semibold text-cream underline underline-offset-2">
                Download the Wicket filter
              </a>
              .
            </li>
            <li>In Gmail: Settings → See all settings → Filters and Blocked Addresses → Import filters.</li>
            <li>Choose the file, then Create filters.</li>
          </ol>
          <p className="mt-2 text-[13px] leading-relaxed text-cream/60">
            Wicket mail is then starred, marked important (so your phone buzzes even on high-priority-only), kept out of spam and pinned to Primary.
          </p>
        </details>
      </Row>
      <Row
        icon="ui-telegram-logo"
        tone="violet"
        title="Telegram"
        detail="A message the moment a case is granted."
        status={!ch.telegram.available ? <Chip tone="off">Bot not set up</Chip> : ch.telegram.connected ? <Chip tone="live">Connected</Chip> : <Chip tone="waiting">Waiting for you</Chip>}
      >
        {ch.telegram.available && !ch.telegram.connected && ch.telegram.link && (
          <div className="flex flex-wrap items-center gap-3">
            <a href={ch.telegram.link} target="_blank" rel="noreferrer" className="btn-game btn-cream min-h-12! text-[19px]!">
              <Icon name="ui-telegram-logo" className="size-[1.1em]" />
              Open Telegram
            </a>
            <span className="text-[14px] text-cream/65">Press Start in the bot. This page updates on its own.</span>
          </div>
        )}
      </Row>
    </ul>
  );
}

function Row({ icon, tone, title, detail, status, children }: { icon: IconName; tone: "jade" | "gold" | "violet"; title: string; detail: string; status: ReactNode; children?: ReactNode }) {
  return (
    <li className="rounded-[16px] border-[3px] border-line bg-[#191411] p-4 shadow-[inset_0_2px_0_rgba(255,255,255,.06)]">
      <div className="flex items-center gap-3">
        <IconTile icon={icon} tone={tone} className="size-12" />
        <div className="min-w-0 flex-1">
          <p className="title-game-sm text-[22px] text-cream">{title}</p>
          <p className="mt-0.5 truncate text-[14px] text-cream/70">{detail}</p>
        </div>
        <div className="shrink-0">{status}</div>
      </div>
      {children && <div className="mt-3 space-y-2 sm:pl-[60px]">{children}</div>}
    </li>
  );
}

function ChannelsStep({ owner, onOwner, sample, onDone }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean; onDone: () => void }) {
  return (
    <StepPanel banner="Step 3 of 4" icon="paper-plane" title="Where should the Keeper alert you?">
      <div id="channels">
        <ChannelRows owner={owner} onOwner={onOwner} sample={sample} />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-sm text-[14px] text-cream/65">You can change these any time from your office.</p>
          <GameButton icon="ui-arrow-right" onClick={onDone} className="w-full sm:w-auto">
            Continue
          </GameButton>
        </div>
      </div>
    </StepPanel>
  );
}

function PublishStep({ owner, onOwner, sample }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <StepPanel
      banner="Step 4 of 4"
      icon="door-ring-handle"
      title="Open the door"
      lead="Once it's open, anyone with the link can knock. Put it where people already find you: your bio, your email signature, your site's contact page."
    >
      <div id="publish">
        <Nameplate owner={owner} />
        {error && <ErrorLine>{error}</ErrorLine>}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <Link href={`/w/${owner.slug}`} target="_blank" className={textLink}>
            Preview the door
          </Link>
          <GameButton
            icon="door-ring-handle"
            disabled={busy}
            className="w-full sm:w-auto"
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
          </GameButton>
        </div>
      </div>
    </StepPanel>
  );
}

/** The owner's name plate: a gold-rimmed card, like the visitor's ruling card. */
function Nameplate({ owner }: { owner: Owner }) {
  return (
    <div className="inline-flex max-w-full items-center gap-4 rounded-[18px] border-[3px] border-line bg-[linear-gradient(180deg,#ffe48a,#d9a43a_55%,#b3761b)] p-[5px] shadow-[0_6px_0_rgba(0,0,0,.55)]">
      <div className="flex min-w-0 items-center gap-4 rounded-[13px] border-[3px] border-line bg-[linear-gradient(180deg,#2d2621,#15110e)] py-3 pr-6 pl-3">
        <WicketAppIcon className="size-14 shrink-0" />
        <div className="min-w-0">
          <p className="font-game text-[14px] text-jade-hi">The door of</p>
          <p className="title-game-sm truncate text-[28px] text-cream sm:text-[32px]">{owner.displayName}</p>
          {owner.title && <p className="mt-1 truncate text-[14px] text-cream/65">{owner.title}</p>}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// The inbox tray

const VIEWS = [
  { id: "pile", label: "For you", hint: "Granted by the Keeper" },
  { id: "turned-away", label: "Turned away", hint: "Kept on file" },
  { id: "in-progress", label: "In progress", hint: "Still with the Keeper" },
  { id: "all", label: "All", hint: "" },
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
      <PageHead kicker="Inbox" title="Tonight's pile" />
      <div role="tablist" aria-label="Filter cases" className="mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {VIEWS.map((v) => {
          const on = view === v.id;
          const n = countFor(v.id);
          return (
            <button
              key={v.id}
              role="tab"
              aria-selected={on}
              onClick={() => {
                if (!sample) setData(null);
                setView(v.id);
              }}
              className={`flex min-h-12 items-center justify-between gap-2 rounded-[14px] border-[3px] border-line px-3 font-game text-[15px] leading-none whitespace-nowrap min-[380px]:text-[17px] sm:px-3.5 transition-[transform,filter,box-shadow] duration-150 hover:brightness-110 active:translate-y-[3px] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-gold sm:justify-start ${
                on
                  ? "bg-[linear-gradient(180deg,var(--color-jade-hi),var(--color-jade)_55%,#36b673)] text-jade-ink shadow-[inset_0_3px_0_rgba(255,255,255,.5),0_4px_0_var(--color-line)] active:shadow-[inset_0_3px_0_rgba(255,255,255,.5),0_1px_0_var(--color-line)]"
                  : "bg-[linear-gradient(180deg,#3a322b,#221c18)] text-cream shadow-[inset_0_2px_0_rgba(255,255,255,.12),0_4px_0_rgba(0,0,0,.6)] active:shadow-[0_1px_0_rgba(0,0,0,.6)]"
              }`}
            >
              {v.label}
              <span className={`grid h-6 min-w-6 place-items-center rounded-[8px] border-[2.5px] border-line px-1 text-[13px] tabular-nums ${on ? "bg-jade-ink text-jade-hi" : n > 0 && v.id === "pile" ? "bg-gold text-[#3a2405]" : "bg-[#15110e] text-cream/70"}`}>
                {n}
              </span>
            </button>
          );
        })}
      </div>

      {error && <ErrorLine>{error}</ErrorLine>}
      {!data && !error && (
        <p role="status" className="font-game text-[18px] text-cream/60">
          Loading your inbox…
        </p>
      )}
      {data && data.submissions.length === 0 && (
        <motion.div {...enter} className="panel-game flex flex-col items-center gap-3 px-6 py-10 text-center">
          <IconTile icon="ui-tray" tone="gold" className="size-16" />
          <p className="title-game-sm mt-2 text-[26px] text-cream">Nothing here yet</p>
          <p className="max-w-sm text-[15px] text-cream/70">
            {view === "pile" ? "When the Keeper grants a case, it lands here and you're notified." : "Nothing in this pile. Every case is kept, so check the other piles."}
          </p>
        </motion.div>
      )}

      <ul className="grid gap-5">
        <AnimatePresence initial={false}>
          {data?.submissions.map((s, i) => (
            <motion.li key={s.id} layout initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1, transition: { ...springIn, delay: i * 0.05 } }} exit={{ opacity: 0, scale: 0.98 }}>
              <CaseCard s={s} sample={sample} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

function CaseCard({ s, sample }: { s: CaseListItem; sample: boolean }) {
  const declined = s.status === "declined";
  const ring = s.status === "surfaced" ? "before:bg-jade" : declined ? "before:bg-ember" : "before:bg-[#4a4038]";
  return (
    <Link
      href={`/review/${s.id}${sample ? "?sample=1" : ""}`}
      className={`panel-game group relative block overflow-hidden p-4 pl-6 transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(.2,0,0,1)] before:absolute before:inset-y-0 before:left-0 before:w-[7px] before:border-r-[3px] before:border-line hover:-translate-y-1 hover:shadow-[inset_0_2px_0_rgba(255,255,255,.1),0_10px_0_rgba(0,0,0,.55)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-gold active:translate-y-[3px] active:shadow-[inset_0_2px_0_rgba(255,255,255,.1),0_2px_0_rgba(0,0,0,.55)] sm:p-5 sm:pl-7 ${ring}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="title-game-sm text-[24px] break-words text-cream sm:text-[28px]">{s.visitorName}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <RulingTag status={s.status} />
            {!declined && s.status !== "failed" && s.recipientStatus !== "new" && <Chip tone={s.recipientStatus}>{s.recipientStatus.charAt(0).toUpperCase() + s.recipientStatus.slice(1)}</Chip>}
            {!declined && s.recipientStatus === "new" && s.status === "surfaced" && <Chip tone="new">New</Chip>}
            {s.urgency === "high" && !declined && <UrgentTag />}
          </div>
        </div>
        {s.score != null && (
          <div className="shrink-0 pt-1 pl-3">
            <ResourcePill icon="star-medal" color={declined ? "#9b8f84" : "#ffd25a"}>
              <span className="tabular-nums">{s.score}</span>
            </ResourcePill>
          </div>
        )}
      </div>
      <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-cream/80">{s.summary ?? "Still with the Keeper."}</p>
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[13px] text-cream/55" suppressHydrationWarning>
          <Icon name="ui-clock" className="size-4" />
          {timeAgo(s.createdAt)}
        </p>
        <span className="inline-flex min-h-10 items-center gap-1.5 rounded-[12px] border-[3px] border-line bg-[linear-gradient(180deg,#fff6e1,#e9d8b4)] px-3.5 font-game text-[16px] text-[#3a2a15] shadow-[inset_0_2px_0_rgba(255,255,255,.7),0_3px_0_var(--color-line)] transition-transform duration-150 group-hover:translate-x-0.5">
          Open the case file
          <Icon name="ui-arrow-right" className="size-4" />
        </span>
      </div>
    </Link>
  );
}

const noSubscribe = () => () => {};
/** The site origin, read after hydration so server and client render the same first frame. */
const useOrigin = () => useSyncExternalStore(noSubscribe, () => location.origin, () => "");

function useCopy(url: string) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const ok = await navigator.clipboard.writeText(url).then(
      () => true,
      () => false,
    );
    if (!ok) return; // the link stays visible beside the button to copy by hand
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return { copied, copy };
}

/** The door's address with Copy (and Share where the phone offers it). Shown on every screen size. */
function DoorLink({ owner }: { owner: Owner }) {
  const url = `${useOrigin()}/w/${owner.slug}`;
  const { copied, copy } = useCopy(url);
  const canShare = useSyncExternalStore(noSubscribe, () => typeof navigator.share === "function", () => false);
  return (
    <div className="mt-6">
      <Label>Your door&apos;s link</Label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="field-game flex min-w-0 flex-1 items-center gap-2 px-4 py-3 break-all text-jade-hi hover:text-jade sm:break-normal"
        >
          <Icon name="ui-link" className="size-5 shrink-0 text-cream/50" />
          <span className="min-w-0 sm:truncate">{url.replace(/^https?:\/\//, "")}</span>
        </a>
        <div className="flex gap-3">
          <GameButton icon={copied ? "ui-check" : "ui-copy"} onClick={copy} aria-live="polite" className="min-h-[52px]! flex-1 text-[19px]! sm:flex-none">
            {copied ? "Copied" : "Copy link"}
          </GameButton>
          {canShare && (
            <GameButton
              tone="cream"
              icon="ui-share-network"
              onClick={() => navigator.share({ title: `The door of ${owner.displayName}`, url }).catch(() => {})}
              className="min-h-[52px]! flex-1 text-[19px]! sm:flex-none"
            >
              Share
            </GameButton>
          )}
        </div>
      </div>
    </div>
  );
}

function DoorCard({ owner }: { owner: Owner }) {
  const url = `${useOrigin()}/w/${owner.slug}`;
  const { copied, copy } = useCopy(url);
  return (
    <motion.div {...enter} className="panel-game relative p-5 pt-7 lg:sticky lg:top-6">
      <PanelBanner tone="gold" icon="door">
        Your door
      </PanelBanner>
      <div className="flex items-center gap-3">
        <WicketAppIcon className="size-12 shrink-0" />
        <div className="min-w-0">
          <p className="title-game-sm truncate text-[24px] text-cream">{owner.displayName}</p>
          <GameTag tone={owner.published ? "jade" : "dark"} className="mt-1.5">
            {owner.published ? "Open" : "Closed"}
          </GameTag>
        </div>
      </div>
      <div className="field-game mt-4 flex items-center gap-2 py-1 pr-1 pl-3.5">
        <span className="min-w-0 flex-1 truncate text-[14px] text-cream/85">{url.replace(/^https?:\/\//, "")}</span>
        <button
          type="button"
          onClick={copy}
          aria-live="polite"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[10px] border-[2.5px] border-line bg-[linear-gradient(180deg,var(--color-jade-hi),var(--color-jade))] px-3 font-game text-[15px] text-jade-ink shadow-[inset_0_2px_0_rgba(255,255,255,.5)] active:translate-y-px focus-visible:outline-3 focus-visible:outline-gold"
        >
          <Icon name={copied ? "ui-check" : "ui-copy"} className="size-4" />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <Link href={`/w/${owner.slug}`} target="_blank" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-semibold text-cream/70 underline decoration-cream/30 underline-offset-4 hover:text-cream">
        <Icon name="door-ring-handle" className="size-4 text-gold" />
        Knock on it yourself
      </Link>
    </motion.div>
  );
}

function RulesPanel({ owner, onOwner, sample }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean }) {
  const [c, setC] = useState<Criteria>(owner.criteria ?? EMPTY_RULES);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  return (
    <div>
      <PageHead kicker="House rules" title="Who gets in" />
      <RulesEditor value={c} onChange={(v) => (setC(v), setSaved("idle"))} />
      <div className="mt-8 flex flex-wrap items-center justify-end gap-4">
        {saved === "saved" && (
          <span role="status" className="flex items-center gap-1.5 text-[14px] font-semibold text-jade-hi">
            <Icon name="ui-check" className="size-4" />
            Saved. The Keeper uses these from the next knock.
          </span>
        )}
        {saved === "error" && (
          <span role="alert" className="text-[14px] font-semibold text-[#ff9b8a]">
            Couldn&apos;t save. Check your connection and try again.
          </span>
        )}
        <GameButton
          icon="checked-shield"
          className="w-full sm:w-auto"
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
        </GameButton>
      </div>
    </div>
  );
}

function ChannelsPanel({ owner, onOwner, sample }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean }) {
  return (
    <div>
      <PageHead kicker="Alerts" title="How you hear about it" />
      <div className="panel-game p-4 sm:p-6">
        <ChannelRows owner={owner} onOwner={onOwner} sample={sample} />
      </div>
    </div>
  );
}

function DoorPanel({ owner, onOwner, sample }: { owner: Owner; onOwner: (o: Owner) => void; sample: boolean }) {
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <PageHead kicker="Your door" title="It's open" />
      <div className="panel-game relative p-5 pt-8 sm:p-8 sm:pt-9">
        <PanelBanner icon="door-ring-handle">Open for knocks</PanelBanner>
        <Nameplate owner={owner} />
        <DoorLink owner={owner} />
        <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-cream/75">Share the link anywhere people try to reach you. Close the door to stop new knocks; nothing already filed is lost.</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[16px] border-[3px] border-line bg-[#191411] p-3 pl-4">
          <div className="flex items-center gap-3">
            <span className="relative grid size-3 place-items-center" aria-hidden>
              <span className="absolute size-3 rounded-full bg-jade motion-safe:animate-ping" />
              <span className="size-3 rounded-full border-2 border-line bg-jade" />
            </span>
            <p className="font-game text-[18px] text-cream">The door is open</p>
          </div>
          <GameButton
            tone="ember"
            icon="padlock"
            disabled={busy}
            className="w-full text-[19px]! sm:w-auto"
            onClick={async () => {
              if (sample) return;
              setErr(null);
              setBusy(true);
              try {
                onOwner((await office.publish(false)).recipient);
              } catch {
                setErr("Couldn't close the door. Try again in a moment.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Closing…" : "Close the door for now"}
          </GameButton>
        </div>
        {err && <ErrorLine>{err}</ErrorLine>}
      </div>
    </div>
  );
}
