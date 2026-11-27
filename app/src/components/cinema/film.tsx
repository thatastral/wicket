"use client";

import { useEffect, useRef } from "react";

/** Animated film grain drawn to a tiny canvas and scaled up: cheap, organic, never static. */
export function FilmGrain({ opacity = 0.11 }: { opacity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const w = (c.width = 256);
    const h = (c.height = 256);
    const img = ctx.createImageData(w, h);
    let raf = 0;
    let last = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = (t: number) => {
      if (t - last > 42) {
        // ~24fps, like a projector
        last = t;
        for (let i = 0; i < img.data.length; i += 4) {
          const v = (Math.random() * 255) | 0;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-40 h-full w-full mix-blend-overlay"
      style={{ opacity, imageRendering: "pixelated" }}
    />
  );
}

/** 2.39:1 letterbox. Bars ease in like a curtain on first mount. */
export function Letterbox({ open }: { open: boolean }) {
  const bar = "pointer-events-none fixed inset-x-0 z-30 bg-black transition-[height] duration-[1400ms] ease-[cubic-bezier(.7,0,.2,1)]";
  const h = open ? "max(0px, calc((100vh - 100vw / 2.39) / 2))" : "50vh";
  return (
    <>
      <div aria-hidden className={`${bar} top-0`} style={{ height: h }} />
      <div aria-hidden className={`${bar} bottom-0`} style={{ height: h }} />
    </>
  );
}

/** Soft vignette + a whisper of projector flicker on the whole frame. */
export function ProjectorVeil() {
  return (
    <div
      aria-hidden
      className="projector-veil pointer-events-none fixed inset-0 z-20"
      style={{
        background: "radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,.55) 100%)",
      }}
    />
  );
}
