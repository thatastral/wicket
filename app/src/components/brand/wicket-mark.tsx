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

/** WICKET with the I drawn as the small lit door. Size it with font-size. */
export function WicketWordmark({ className, glow = true }: { className?: string; glow?: boolean }) {
  return (
    <span
      className={`inline-flex items-baseline font-display leading-none tracking-[0.06em] uppercase ${className ?? ""}`}
      aria-label="Wicket"
      role="img"
    >
      <span aria-hidden>W</span>
      <span aria-hidden className="relative mx-[0.06em] inline-block h-[0.72em] w-[0.2em] self-baseline">
        <span
          className="absolute inset-0"
          style={{
            background: glow
              ? "linear-gradient(180deg,#fff1d6 0%,#F3C77A 45%,#c9833a 100%)"
              : "currentColor",
            boxShadow: glow ? "0 0 0.35em rgba(243,199,122,.45)" : undefined,
          }}
        />
        <span
          className="absolute top-0 -left-[0.07em] h-full w-[0.1em] bg-current"
          style={{ clipPath: "polygon(100% 0, 0 8%, 0 100%, 100% 100%)" }}
        />
      </span>
      <span aria-hidden>CKET</span>
    </span>
  );
}
