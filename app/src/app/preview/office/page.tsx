"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { KeeperMood, OfficeShot } from "@/components/scenes/office/office-scene";

const OfficeScene = dynamic(() => import("@/components/scenes/office/office-scene").then((m) => m.OfficeScene), { ssr: false });

export default function OfficePreview() {
  const [mood, setMood] = useState<KeeperMood>("idle");
  const [shot, setShot] = useState<OfficeShot>("seat");
  const [slam, setSlam] = useState(0);
  return (
    <main className="fixed inset-0 bg-black">
      <OfficeScene mood={mood} shot={shot} slam={slam} />
      <div className="fixed top-3 left-3 z-10 flex flex-wrap gap-1 font-type text-xs">
        {(["idle", "listening", "reading", "asking", "stamping", "pleased", "sorry"] as const).map((m) => (
          <button key={m} onClick={() => setMood(m)} className="bg-white/10 px-2 py-1 text-white">{m}</button>
        ))}
        {(["arrive", "seat", "lean", "challenge", "desk"] as const).map((s) => (
          <button key={s} onClick={() => setShot(s)} className="bg-white/20 px-2 py-1 text-white">{s}</button>
        ))}
        <button onClick={() => setSlam((v) => v + 1)} className="bg-red-900 px-2 py-1 text-white">slam</button>
      </div>
    </main>
  );
}
