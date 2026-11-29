/**
 * Wicket identity.
 *
 * The mark: a great arched gate in black, a small door cut into it, and a wedge of
 * lamplight falling out of that small door onto the ground. Reads like an old studio
 * ident at 16px and like a poster at 600px.
 *
 * The wordmark: WICKET in League Gothic, where the I is that small lit door.
 */

export function WicketMark({ className, glow = true }: { className?: string; glow?: boolean }) {
  const light = glow ? "#F3C77A" : "currentColor";
  return (
    <svg viewBox="0 0 40 56" className={className} aria-hidden fill="none">
      <defs>
        <linearGradient id="wk-spill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light} stopOpacity={glow ? 0.55 : 0.35} />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* the great gate */}
      <path
        d="M3 44V17C3 8.7 10.6 2 20 2s17 6.7 17 15v27H25.5V29.5h-9V44H3Z"
        fill="currentColor"
      />
      {/* the seam where the gate's two leaves meet */}
      <path d="M20 4.5V27" stroke="#000" strokeOpacity=".35" strokeWidth="1" />
      {/* the wicket: lit from within */}
      <rect x="16.5" y="29.5" width="9" height="14.5" fill={light} />
      {/* its leaf, swung open toward us */}
      <path d="M16.5 29.5 12.6 31v14.4l3.9-1.4z" fill="currentColor" />
      {/* light falling out onto the street */}
      <path d="M16.5 44h9l7 10H9.5z" fill="url(#wk-spill)" />
      <path d="M2 44h36" stroke="currentColor" strokeWidth="1" strokeOpacity=".5" />
    </svg>
  );
}

/**
 * WICKET in Lilita One with a dark game outline; the I is a small arched door with its wicket lit from within.
 * Tight tracking. Size it with font-size.
 */
export function WicketWordmark({ className, glow = true }: { className?: string; glow?: boolean }) {
  return (
    <span
      className={`inline-flex items-end font-game leading-none tracking-[-0.01em] text-cream ${className ?? ""}`}
      style={{ WebkitTextStroke: "0.075em #14100c", paintOrder: "stroke fill", filter: "drop-shadow(0 0.07em 0 #14100c)" }}
      aria-label="Wicket"
      role="img"
    >
      <span aria-hidden>W</span>
      <span
        aria-hidden
        className="relative mx-[0.035em] mb-[0.105em] inline-block h-[0.7em] w-[0.4em] rounded-t-[0.2em] rounded-b-[0.05em]"
        style={{ border: "0.075em solid #14100c", background: "linear-gradient(180deg,#8a5532,#4a2a16)", boxShadow: "inset 0 0.04em 0 rgba(255,255,255,.25)" }}
      >
        <span
          className="absolute bottom-[0.03em] left-1/2 h-[0.34em] w-[0.16em] -translate-x-1/2 rounded-[0.04em]"
          style={{
            background: glow ? "linear-gradient(180deg,#fff2bd,#ffd25a)" : "currentColor",
            boxShadow: glow ? "0 0 0.25em rgba(255,210,90,.9), 0 0 0.55em rgba(255,180,60,.55)" : undefined,
          }}
        />
      </span>
      <span aria-hidden>CKET</span>
    </span>
  );
}

/** The app icon: the arched door on a dark tile. */
export function WicketAppIcon({ className = "size-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <radialGradient id="wai-bg" cx="50%" cy="30%" r="75%"><stop offset="0" stopColor="#3a2c22" /><stop offset="1" stopColor="#17110d" /></radialGradient>
        <linearGradient id="wai-door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5532" /><stop offset="1" stopColor="#4a2a16" /></linearGradient>
        <linearGradient id="wai-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2bd" /><stop offset="1" stopColor="#ffd25a" /></linearGradient>
        <filter id="wai-glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.4" /></filter>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#wai-bg)" stroke="#14100c" strokeWidth="3" />
      <path d="M21 52V24a11 11 0 0 1 22 0v28z" fill="url(#wai-door)" stroke="#14100c" strokeWidth="3" strokeLinejoin="round" />
      <rect x="27.5" y="33" width="9" height="17" rx="2" fill="#ffd25a" filter="url(#wai-glow)" opacity=".9" />
      <rect x="27.5" y="33" width="9" height="17" rx="2" fill="url(#wai-lit)" />
    </svg>
  );
}
