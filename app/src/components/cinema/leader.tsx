"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

/**
 * Academy-style film leader while the reel loads: 3, 2, 1, with a sweeping hand.
 * It holds on "1" until the scene is ready, then cuts.
 */
export function Leader({ progress, ready, onDone }: { progress: number; ready: boolean; onDone: () => void }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (n > 1) {
      const t = setTimeout(() => setN((v) => v - 1), 900);
      return () => clearTimeout(t);
    }
    if (ready) {
      const t = setTimeout(onDone, 700);
      return () => clearTimeout(t);
    }
  }, [n, ready, onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-[#0b0b0a]"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.08 } }}
      role="status"
      aria-label={`Loading the scene, ${Math.round(progress)} percent`}
    >
      <div className="relative grid size-[min(52vh,52vw)] place-items-center">
        <div className="absolute inset-0 rounded-full border border-[#d8d2c4]/50" />
        <div className="absolute inset-[9%] rounded-full border border-[#d8d2c4]/35" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-[#d8d2c4]/25" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-[#d8d2c4]/25" />
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: "conic-gradient(from 0deg, rgba(216,210,196,.16) 0deg, rgba(216,210,196,.16) 60deg, transparent 60deg)",
            animation: "leader-sweep .9s linear infinite",
          }}
        />
        <AnimatePresence mode="popLayout">
          <motion.span
            key={n}
            className="font-display text-[min(34vh,34vw)] leading-none text-[#d8d2c4]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.9 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.05 }}
          >
            {n}
          </motion.span>
        </AnimatePresence>
      </div>
      <p className="absolute bottom-[8vh] font-type text-xs tracking-[0.3em] text-[#d8d2c4]/50 uppercase">
        Reel one · {Math.round(progress)}%
      </p>
    </motion.div>
  );
}
