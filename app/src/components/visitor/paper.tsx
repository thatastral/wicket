"use client";

import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { motion } from "motion/react";

const grain =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .28 0 0 0 0 .18 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** A sheet of office paper slid across the desk toward the visitor. */
export function Paper({
  children,
  className = "",
  tilt = -0.5,
  ruled = false,
  id,
}: {
  children: ReactNode;
  className?: string;
  tilt?: number;
  ruled?: boolean;
  id?: string;
}) {
  return (
    <motion.section
      key={id}
      initial={{ y: 60, opacity: 0, rotate: tilt - 1.5 }}
      animate={{ y: 0, opacity: 1, rotate: tilt }}
      exit={{ y: 40, opacity: 0, rotate: tilt + 1, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
      transition={{ type: "spring", stiffness: 260, damping: 28, mass: 0.9 }}
      className={`relative rounded-[2px] text-ink shadow-[0_1px_0_rgba(255,255,255,.4)_inset,0_30px_60px_-20px_rgba(0,0,0,.85),0_6px_14px_rgba(0,0,0,.45)] ${className}`}
      style={{
        backgroundColor: "#ece3cf",
        backgroundImage: [
          grain,
          ruled
            ? "repeating-linear-gradient(180deg, transparent 0, transparent 31px, rgba(80,110,140,.22) 31px, rgba(80,110,140,.22) 32px)"
            : "",
          "radial-gradient(ellipse at 30% 0%, rgba(255,250,235,.7), transparent 60%)",
          "linear-gradient(180deg, rgba(0,0,0,0) 70%, rgba(80,60,30,.08))",
        ]
          .filter(Boolean)
          .join(","),
      }}
    >
      {ruled && <span aria-hidden className="absolute inset-y-0 left-12 w-px bg-[#b6473c]/40" />}
      {children}
    </motion.section>
  );
}

export function PaperHeading({ kicker, children }: { kicker?: string; children: ReactNode }) {
  return (
    <header className="mb-4">
      {kicker && <p className="font-type text-[11px] tracking-[0.22em] text-ink/55 uppercase">{kicker}</p>}
      <h2 className="mt-1 font-display text-[30px] leading-[0.95] font-extrabold tracking-[0.01em] uppercase">{children}</h2>
    </header>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "stamp" | "ghost" | "lamp" };

/** Buttons that belong on paper: an oxblood stamp for the main action, an underlined line for the rest. */
export const PaperButton = forwardRef<HTMLButtonElement, BtnProps>(function PaperButton({ tone = "stamp", className = "", children, ...rest }, ref) {
  const base =
    "inline-flex min-h-11 items-center justify-center gap-2 transition-[transform,background-color,color,box-shadow] duration-150 ease-[cubic-bezier(.16,1,.3,1)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-3 disabled:pointer-events-none disabled:opacity-45";
  const tones = {
    stamp:
      "rounded-[3px] bg-oxblood px-5 py-2.5 font-display text-[20px] font-extrabold tracking-[0.05em] text-paper uppercase shadow-[0_2px_0_#5a1510,0_8px_18px_-8px_rgba(90,20,15,.8)] hover:bg-[#a52a20] focus-visible:outline-oxblood",
    lamp:
      "rounded-[3px] bg-lamp px-5 py-2.5 font-display text-[20px] font-extrabold tracking-[0.05em] text-ink uppercase shadow-[0_8px_30px_-8px_rgba(255,180,92,.7)] hover:bg-[#ffd796] focus-visible:outline-lamp",
    ghost:
      "px-1 font-type text-[13px] tracking-[0.04em] text-ink/75 underline decoration-ink/30 underline-offset-4 hover:text-ink hover:decoration-ink focus-visible:outline-ink",
  };
  return (
    <button ref={ref} className={`${base} ${tones[tone]} ${className}`} {...rest}>
      {children}
    </button>
  );
});

export const PaperField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }>(
  function PaperField({ label, hint, id, className = "", ...rest }, ref) {
    return (
      <label className={`block ${className}`} htmlFor={id}>
        <span className="font-type text-[11px] tracking-[0.2em] text-ink/60 uppercase">{label}</span>
        <input
          ref={ref}
          id={id}
          className="mt-1 block w-full border-0 border-b border-ink/40 bg-transparent px-0 py-1.5 font-type text-[18px] text-ink placeholder:text-ink/35 focus:border-ink focus:ring-0 focus:outline-none"
          {...rest}
        />
        {hint && <span className="mt-1 block font-serif text-[13px] text-ink/55 italic">{hint}</span>}
      </label>
    );
  },
);

export const PaperArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function PaperArea(
  { className = "", ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={`block w-full resize-none border-0 bg-transparent p-0 font-type text-[17px] leading-[32px] text-ink placeholder:text-ink/35 focus:ring-0 focus:outline-none ${className}`}
      {...rest}
    />
  );
});

/** A rubber-stamp impression: lands big and settles, ink slightly broken. */
export function StampMark({ children, tone = "oxblood", delay = 0 }: { children: ReactNode; tone?: "oxblood" | "ink"; delay?: number }) {
  const color = tone === "oxblood" ? "#9b2a20" : "#2a2f3a";
  return (
    <motion.div
      aria-hidden
      initial={{ scale: 1.9, opacity: 0, rotate: -14 }}
      animate={{ scale: 1, opacity: 0.92, rotate: -8 }}
      transition={{ delay, duration: 0.18, ease: [0.5, 0, 0.75, 0] }}
      className="pointer-events-none inline-block rounded-[6px] border-[4px] px-4 py-1.5 font-display text-[34px] leading-none font-extrabold tracking-[0.08em] uppercase mix-blend-multiply"
      style={{
        color,
        borderColor: color,
        maskImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='60'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.4 1.7'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
      }}
    >
      {children}
    </motion.div>
  );
}
