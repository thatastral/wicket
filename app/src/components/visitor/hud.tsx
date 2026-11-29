"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { WicketWordmark } from "@/components/brand/wicket-mark";
import { SoundToggle } from "@/components/cinema/sound-toggle";
import { Icon } from "@/components/game/icon";
import doorArt from "./art/door-tab.jpg";
import officeArt from "./art/office-tab.jpg";

/** The game HUD shared by the door and the office: logo, resource pills, sound, and the stage tabs. */

export const SPRING = { type: "spring", stiffness: 420, damping: 32, mass: 0.8 } as const;

/** Where each tab's picture is cropped from. */
export const ART = {
  door: { src: doorArt.src, size: "cover", pos: "50% 52%" },
  keeper: { src: officeArt.src, size: "240%", pos: "50% 22%" },
  desk: { src: officeArt.src, size: "170%", pos: "50% 86%" },
} as const;

export function TopBar({ pills, hideLogoOnMobile = false }: { pills?: ReactNode; hideLogoOnMobile?: boolean }) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center gap-3 px-4 pt-[max(14px,env(safe-area-inset-top))] sm:px-8 sm:pt-7 lg:px-12">
      <Link
        href="/"
        aria-label="Wicket home"
        className={`pointer-events-auto shrink-0 rounded-[10px] transition-transform duration-150 hover:-translate-y-px focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-gold ${hideLogoOnMobile ? "hidden sm:inline-flex" : "inline-flex"}`}
      >
        <WicketWordmark className="text-[32px] sm:text-[42px]" />
      </Link>
      <div className="pointer-events-auto flex min-w-0 flex-1 items-center justify-start gap-4 pl-3 sm:justify-end sm:gap-5">{pills}</div>
      <SoundToggle className="pointer-events-auto" />
    </header>
  );
}

export type TabTag = { label: string; tone: "gold" | "jade" | "dark" };
export type Tab = {
  title: string;
  art: keyof typeof ART;
  current?: boolean;
  locked?: boolean;
  tag?: TabTag;
  href?: string;
  onClick?: () => void;
};

/** Desktop-only rail of banner tabs on the left edge. Purely a map of where you are, unless a tab has an action. */
export function StageTabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const reduce = useReducedMotion();
  return (
    <nav aria-label={label} className="pointer-events-none fixed top-[118px] left-12 z-30 hidden xl:block">
      <ol className="grid gap-[18px]">
        {tabs.map((t, i) => (
          <motion.li
            key={t.title}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SPRING, delay: 0.08 + i * 0.05 }}
            className="pointer-events-auto"
          >
            <TabCard tab={t} />
          </motion.li>
        ))}
      </ol>
    </nav>
  );
}

function TabCard({ tab }: { tab: Tab }) {
  const a = ART[tab.art];
  const body = (
    <>
      <span
        aria-hidden
        className="absolute inset-0 overflow-hidden rounded-[12px] bg-panel-2 bg-no-repeat after:absolute after:inset-0 after:bg-[linear-gradient(0deg,rgba(0,0,0,.8),transparent_62%)]"
        style={{ backgroundImage: `url(${a.src})`, backgroundSize: a.size, backgroundPosition: a.pos }}
      />
      {tab.locked && (
        <span aria-hidden className="absolute inset-0 z-[1] grid place-items-center rounded-[12px] bg-[rgba(10,8,6,.62)] text-cream">
          <Icon name="padlock" className="size-9 drop-shadow-[0_3px_0_rgba(0,0,0,.7)]" />
        </span>
      )}
      <b className="absolute bottom-2.5 left-3.5 z-[2] font-game text-[22px] leading-none font-normal text-[#fffaf0] [text-shadow:0_2px_0_#000]">{tab.title}</b>
      {tab.tag && (
        <span
          className={`tag-game absolute -bottom-3 -left-2 z-[3] h-[26px]! text-[15px]! ${tab.tag.tone === "jade" ? "is-jade" : tab.tag.tone === "dark" ? "is-dark" : ""}`}
        >
          {tab.tag.label}
        </span>
      )}
      {tab.locked && <span className="sr-only">(locked)</span>}
    </>
  );
  const base = `chunk relative block h-[116px] w-[248px] rounded-[16px] ${
    tab.current ? "outline-4 outline-offset-3 outline-jade shadow-[0_0_0_10px_rgba(79,209,139,.18),0_5px_0_rgba(0,0,0,.55)]!" : ""
  }`;
  const interactive = "transition-transform duration-150 ease-out hover:-translate-y-0.5 active:translate-y-[3px] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-gold";
  if (tab.href)
    return (
      <Link href={tab.href} className={`${base} ${interactive}`}>
        {body}
      </Link>
    );
  if (tab.onClick)
    return (
      <button type="button" onClick={tab.onClick} className={`${base} ${interactive} text-left`}>
        {body}
      </button>
    );
  return (
    <div className={base} aria-current={tab.current ? "step" : undefined}>
      {body}
    </div>
  );
}

/** Darkens the left and bottom of the frame so type and tabs sit on something. */
export function Shade({ left = true, bottom = true }: { left?: boolean; bottom?: boolean }) {
  const layers = [
    left ? "linear-gradient(90deg, rgba(14,11,9,.88) 0 14%, rgba(14,11,9,.2) 38%, transparent 55%)" : "",
    bottom ? "linear-gradient(0deg, rgba(14,11,9,.92), rgba(14,11,9,.35) 34%, transparent 52%)" : "",
  ].filter(Boolean);
  return <div aria-hidden className="pointer-events-none fixed inset-0 z-20" style={{ background: layers.join(",") }} />;
}

/** What the Keeper is saying right now: Rubik on cream, heavy shadow so it reads over any frame. */
export function Subtitle({ children }: { children: ReactNode }) {
  return (
    <p className="max-w-[min(760px,92vw)] text-center font-ui text-[clamp(16px,1.3vw,19px)] leading-snug font-semibold text-cream [text-shadow:0_2px_0_#000,0_0_14px_rgba(0,0,0,.95),0_0_28px_rgba(0,0,0,.85)]">
      <span className="font-game font-normal text-jade-hi">The Keeper</span> <span aria-hidden className="text-cream/50">·</span> {children}
    </p>
  );
}

/** A full-screen sheet for the door's side panels (house rules, the Keeper). */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-[2px] sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="panel-game relative max-h-[calc(100dvh-24px)] w-full max-w-[520px] overflow-y-auto overscroll-contain px-5 pt-6 pb-5 sm:px-7 sm:pt-7 sm:pb-6"
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98, transition: { duration: 0.14 } }}
        transition={SPRING}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="title-game-sm text-[30px] text-[#fffaf0] sm:text-[34px]">{title}</h2>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close"
            className="chunk -mt-1 grid size-11 shrink-0 place-items-center rounded-[12px] bg-[linear-gradient(180deg,#3a322b,#221c18)] text-cream transition-transform duration-100 active:translate-y-[3px] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <Icon name="ui-x" className="size-5" />
          </button>
        </div>
        <div className="mt-4 font-ui text-[16px] leading-[24px] font-medium text-cream/85">{children}</div>
        {footer && <div className="mt-6">{footer}</div>}
      </motion.section>
    </motion.div>
  );
}
