"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Criteria } from "@/lib/client/office";
import { Icon, type IconName } from "@/components/game/icon";
import { IconTile } from "@/components/game/kit";

type Kind = "in" | "out" | "must";
const KIND: Record<Kind, { tile: IconName; tone: "jade" | "ember" | "gold"; row: IconName; rowColor: string }> = {
  in: { tile: "checked-shield", tone: "jade", row: "checked-shield", rowColor: "text-jade" },
  out: { tile: "cancel", tone: "ember", row: "cancel", rowColor: "text-[#ff8a7a]" },
  must: { tile: "scroll-unfurled", tone: "gold", row: "quill-ink", rowColor: "text-gold" },
};

/** The house rules as game panels: each list is editable row by row. */
export function RulesEditor({ value, onChange }: { value: Criteria; onChange: (c: Criteria) => void }) {
  const set = <K extends keyof Criteria>(k: K, v: Criteria[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <RuleCard kind="in" title="Gets in" hint="What you want to hear about" items={value.wants} onChange={(v) => set("wants", v)} />
      <RuleCard kind="out" title="Turned away" hint="What you don't" items={value.avoids} onChange={(v) => set("avoids", v)} />
      <RuleCard kind="must" title="Every visitor must mention" hint="Shown to visitors before they speak" items={value.mustInclude} onChange={(v) => set("mustInclude", v)} max={6} />
      <div className="panel-game p-5">
        <div className="flex items-center gap-3">
          <IconTile icon="door-watcher" tone="violet" className="size-12" />
          <div className="min-w-0">
            <p className="text-[13px] text-cream/60">How the Keeper behaves</p>
            <h3 className="title-game-sm text-[24px] text-cream">His manner</h3>
          </div>
        </div>
        <label className="mt-4 block">
          <span className="font-game text-[15px] text-gold">His one question</span>
          <textarea
            ref={grow}
            value={value.challengeStyle}
            onChange={(e) => {
              grow(e.currentTarget);
              set("challengeStyle", e.target.value);
            }}
            rows={2}
            maxLength={300}
            className="field-game mt-1.5 block resize-none overflow-hidden px-4 py-3 leading-6"
          />
        </label>
        <fieldset className="mt-4">
          <legend className="font-game text-[15px] text-gold">How strict</legend>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-[14px] border-[3px] border-line bg-[#0f0c0a] p-1.5">
            {(["lenient", "balanced", "strict"] as const).map((b) => (
              <label key={b} className="relative cursor-pointer">
                <input type="radio" name="bar" value={b} checked={value.bar === b} onChange={() => set("bar", b)} className="peer sr-only" />
                <span className="flex min-h-11 items-center justify-center rounded-[10px] border-[3px] border-transparent font-game text-[16px] text-cream/65 capitalize transition-[color,background,transform] duration-150 peer-checked:border-line peer-checked:bg-[linear-gradient(180deg,var(--color-jade-hi),var(--color-jade))] peer-checked:text-jade-ink peer-checked:shadow-[inset_0_2px_0_rgba(255,255,255,.5)] peer-focus-visible:outline-3 peer-focus-visible:outline-gold hover:text-cream active:translate-y-px">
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

function RuleCard({ kind, title, hint, items, onChange, max = 12 }: { kind: Kind; title: string; hint: string; items: string[]; onChange: (v: string[]) => void; max?: number }) {
  const [draft, setDraft] = useState("");
  const k = KIND[kind];
  const add = () => {
    const v = draft.trim();
    if (!v || items.length >= max) return;
    onChange([...items, v]);
    setDraft("");
  };
  return (
    <div className="panel-game p-5">
      <div className="flex items-center gap-3">
        <IconTile icon={k.tile} tone={k.tone} className="size-12" />
        <div className="min-w-0">
          <p className="text-[13px] text-cream/60">{hint}</p>
          <h3 className="title-game-sm text-[24px] text-cream">{title}</h3>
        </div>
        <span className="ml-auto shrink-0 font-game text-[15px] text-cream/50 tabular-nums">
          {items.length}/{max}
        </span>
      </div>
      <ul className="mt-4 grid gap-2">
        <AnimatePresence initial={false}>
          {items.map((it, i) => (
            <motion.li
              key={i}
              layout
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 500, damping: 36 }}
              className="flex items-start gap-2 rounded-[12px] border-[3px] border-line bg-[#0f0c0a] py-1 pr-1 pl-3 shadow-[inset_0_3px_0_rgba(0,0,0,.55)] focus-within:shadow-[inset_0_3px_0_rgba(0,0,0,.55),0_0_0_3px_rgba(255,210,90,.6)]"
            >
              <Icon name={k.row} className={`mt-[11px] size-[18px] shrink-0 ${k.rowColor}`} />
              <textarea
                ref={grow}
                rows={1}
                value={it}
                onChange={(e) => {
                  grow(e.currentTarget);
                  onChange(items.map((x, j) => (j === i ? e.target.value.replace(/\n/g, " ") : x)));
                }}
                aria-label={`${title}, rule ${i + 1}`}
                className="min-w-0 flex-1 resize-none overflow-hidden border-0 bg-transparent px-0 py-2.5 text-[15px] leading-6 font-semibold text-[#fffaf0] focus:ring-0 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-[9px] text-cream/45 transition-colors hover:bg-ember/20 hover:text-[#ff8a7a] focus-visible:outline-3 focus-visible:outline-gold active:translate-y-px"
                aria-label={`Remove "${it}"`}
              >
                <Icon name="ui-trash" className="size-5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {items.length === 0 && <p className="mt-1 text-[14px] text-cream/50">No rules yet. Add the first one below.</p>}
      {items.length < max && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
          className="mt-3 flex items-stretch gap-2"
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a rule" aria-label={`Add to ${title}`} className="field-game min-h-12! min-w-0 flex-1 px-4" />
          <button type="submit" disabled={!draft.trim()} className="btn-game btn-cream min-h-12! shrink-0 px-4! text-[18px]!">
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
