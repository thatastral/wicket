"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SPRING } from "./hud";

/**
 * Game panels for the visitor's side of the desk (the file keeps its old name: these used to be paper slips).
 */
export function Panel({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      key={id}
      initial={reduce ? { opacity: 0 } : { y: 40, opacity: 0, scale: 0.97 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.98, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
      transition={SPRING}
      className={`panel-game relative ${className}`}
    >
      {children}
    </motion.section>
  );
}

export function PanelHeading({ kicker, children, aside }: { kicker?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        {kicker && <p className="font-game text-[16px] leading-tight text-jade-hi">{kicker}</p>}
        <h2 className="title-game-sm mt-1.5 text-[28px] text-[#fffaf0] sm:text-[32px]">{children}</h2>
      </div>
      {aside}
    </header>
  );
}

export const Field = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }>(function Field(
  { label, hint, id, className = "", ...rest },
  ref,
) {
  return (
    <label className={`block ${className}`} htmlFor={id}>
      <span className="font-game text-[17px] text-cream">{label}</span>
      <input ref={ref} id={id} className="field-game mt-1.5 block px-4" {...rest} />
      {hint && <span className="mt-1.5 block font-ui text-[13px] font-medium text-cream/60">{hint}</span>}
    </label>
  );
});

export const Area = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Area({ className = "", ...rest }, ref) {
  return <textarea ref={ref} className={`field-game block resize-none px-4 py-3 leading-[25px] ${className}`} {...rest} />;
});

/** Plain-language help under a field or at the foot of a panel. */
export function Note({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`font-ui text-[14px] leading-[20px] font-medium text-cream/65 ${className}`}>{children}</p>;
}
