import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./icon";

/** The direction-C building blocks. Styling lives in globals.css (.btn-game, .panel-game, .tag-game…). */

type Tone = "jade" | "cream" | "ember" | "dark";
export function GameButton({ tone = "jade", icon, className = "", children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; icon?: IconName }) {
  return (
    <button type="button" {...rest} className={`btn-game btn-${tone} ${className}`}>
      {icon && <Icon name={icon} className="size-[1.15em] shrink-0" />}
      {children}
    </button>
  );
}

export function GameTag({ tone = "gold", children, className = "" }: { tone?: "gold" | "jade" | "ember" | "dark"; children: ReactNode; className?: string }) {
  return <span className={`tag-game ${tone === "gold" ? "" : `is-${tone}`} ${className}`}>{children}</span>;
}

/** A square icon tile, like an inventory slot. */
export function IconTile({ icon, tone = "jade", className = "size-14" }: { icon: IconName; tone?: "jade" | "gold" | "violet" | "ember"; className?: string }) {
  const bg = {
    jade: "linear-gradient(180deg,#3f9a68,#23613f)",
    gold: "linear-gradient(180deg,#d9a43a,#8b5a12)",
    violet: "linear-gradient(180deg,#6a5fd0,#3a2f86)",
    ember: "linear-gradient(180deg,#b0473c,#6e2219)",
  }[tone];
  const fg = { jade: "#d9ffe8", gold: "#fff3cf", violet: "#e6e1ff", ember: "#ffe0da" }[tone];
  return (
    <span className={`grid shrink-0 place-items-center rounded-[12px] border-[3px] border-line shadow-[inset_0_2px_0_rgba(255,255,255,.25),0_4px_0_rgba(0,0,0,.5)] ${className}`} style={{ background: bg, color: fg }}>
      <Icon name={icon} className="size-[58%] drop-shadow-[0_2px_0_rgba(0,0,0,.5)]" />
    </span>
  );
}

/** Resource pill: a big icon overlapping a dark bar, like a game currency. */
export function ResourcePill({ icon, color, children }: { icon: IconName; color: string; children: ReactNode }) {
  return (
    <span className="chunk relative inline-flex h-10 items-center rounded-[12px] bg-[linear-gradient(180deg,#2d2621,#1a1512)] pr-3.5 pl-10 font-game text-[18px] text-[#fffaf0] sm:h-11 sm:text-[20px]">
      <span className="absolute top-1/2 -left-3 grid size-11 -translate-y-1/2 place-items-center" style={{ color }}>
        <Icon name={icon} className="size-9 drop-shadow-[0_3px_0_rgba(0,0,0,.65)]" />
      </span>
      {children}
    </span>
  );
}
