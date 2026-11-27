/**
 * The Wicket mark. A wicket is the small door cut into a great gate:
 * a tall arched gate, and inside it a small door left ajar with light behind it.
 */
export function WicketMark({ className, glow = true }: { className?: string; glow?: boolean }) {
  return (
    <svg viewBox="0 0 48 64" className={className} aria-hidden fill="none">
      {/* the great gate */}
      <path d="M4 62V22C4 11 13 3 24 3s20 8 20 19v40" stroke="currentColor" strokeWidth="2.5" />
      <path d="M24 3v15" stroke="currentColor" strokeWidth="1.25" opacity=".5" />
      {/* the wicket, ajar */}
      <rect x="16" y="34" width="16" height="28" fill={glow ? "#F3C77A" : "currentColor"} opacity={glow ? 1 : 0.25} />
      <path d="M16 34h11l-3 2v26h-8z" fill="currentColor" />
      <circle cx="22" cy="49" r="1.1" fill={glow ? "#F3C77A" : "#000"} />
    </svg>
  );
}

export function WicketWordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-end gap-2 ${className ?? ""}`}>
      <WicketMark className="h-[1.15em] w-auto" />
      <span className="font-display uppercase leading-none tracking-[0.08em]">Wicket</span>
    </span>
  );
}
