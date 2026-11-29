"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Criteria } from "@/lib/client/office";

/** Door rules as index cards: each list is editable line by line. */
export function RulesEditor({ value, onChange }: { value: Criteria; onChange: (c: Criteria) => void }) {
  const set = <K extends keyof Criteria>(k: K, v: Criteria[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <RuleCard title="Let these in" hint="What you want to hear about" items={value.wants} onChange={(v) => set("wants", v)} accent="#1f3a2c" />
      <RuleCard title="Turn these away" hint="What you don't" items={value.avoids} onChange={(v) => set("avoids", v)} accent="#8e2219" />
      <RuleCard title="Every visitor must mention" hint="Shown to visitors before they speak" items={value.mustInclude} onChange={(v) => set("mustInclude", v)} accent="#a5803e" max={6} />
      <div className="rounded-[2px] bg-paper p-5 text-ink shadow-[0_18px_40px_-18px_rgba(0,0,0,.9)]">
        <p className="font-flourish text-[15px] leading-tight text-ink/70 ">The Keeper&apos;s manner</p>
        <label className="mt-3 block">
          <span className="font-display text-[18px] font-extrabold tracking-[0.03em] uppercase">His one question</span>
          <textarea
            value={value.challengeStyle}
            onChange={(e) => set("challengeStyle", e.target.value)}
            rows={2}
            maxLength={300}
            className="mt-1 block w-full resize-none border-0 border-b border-ink/30 bg-transparent p-0 font-type text-[15px] leading-6 focus:border-ink focus:ring-0 focus:outline-none"
          />
        </label>
        <fieldset className="mt-4">
          <legend className="font-display text-[18px] font-extrabold tracking-[0.03em] uppercase">How strict</legend>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-[3px] bg-ink/10 p-1">
            {(["lenient", "balanced", "strict"] as const).map((b) => (
              <label key={b} className="relative cursor-pointer">
                <input type="radio" name="bar" value={b} checked={value.bar === b} onChange={() => set("bar", b)} className="peer sr-only" />
                <span className="block rounded-[2px] py-1.5 text-center font-type text-[13px] capitalize transition-colors peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-ink">
                  {b}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}

function RuleCard({
  title,
  hint,
  items,
  onChange,
  accent,
  max = 12,
}: {
  title: string;
  hint: string;
  items: string[];
  onChange: (v: string[]) => void;
  accent: string;
  max?: number;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (!v || items.length >= max) return;
    onChange([...items, v]);
    setDraft("");
  };
  return (
    <div className="relative rounded-[2px] bg-paper p-5 pl-6 text-ink shadow-[0_18px_40px_-18px_rgba(0,0,0,.9)]">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ background: accent }} />
      <p className="font-flourish text-[15px] leading-tight text-ink/70 ">{hint}</p>
      <h3 className="font-display text-[22px] font-extrabold tracking-[0.02em] uppercase">{title}</h3>
      <ul className="mt-2 divide-y divide-ink/10">
        <AnimatePresence initial={false}>
          {items.map((it, i) => (
            <motion.li
              key={it + i}
              layout
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="group flex items-start gap-2 py-1.5"
            >
              <textarea
                ref={grow}
                rows={1}
                value={it}
                onChange={(e) => {
                  grow(e.currentTarget);
                  onChange(items.map((x, j) => (j === i ? e.target.value.replace(/\n/g, " ") : x)));
                }}
                aria-label={`${title}, rule ${i + 1}`}
                className="min-w-0 flex-1 resize-none overflow-hidden border-0 bg-transparent p-0 font-type text-[15px] leading-6 focus:ring-0 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                className="-my-2 inline-flex size-11 shrink-0 items-center justify-center font-type text-[13px] text-ink/50 opacity-60 transition-opacity group-hover:opacity-100 hover:text-oxblood focus-visible:opacity-100"
                aria-label={`Remove "${it}"`}
              >
                ✕
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {items.length < max && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
          className="mt-2 flex items-center gap-2"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a rule…"
            className="min-w-0 flex-1 border-0 border-b border-dashed border-ink/30 bg-transparent px-0 py-1 font-type text-[15px] placeholder:text-ink/35 focus:border-ink focus:ring-0 focus:outline-none"
          />
          <button type="submit" className="inline-flex min-h-11 items-center px-2 font-type text-[13px] text-ink/70 underline underline-offset-4 hover:text-ink" disabled={!draft.trim()}>
            Add
          </button>
        </form>
      )}
    </div>
  );
}

/** Textareas that grow with their rule, so long rules are read in full, on any screen. */
function grow(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}
