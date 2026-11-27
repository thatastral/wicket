"use client";

/**
 * Sound for the picture. Real recorded effects (Pixabay) live in /public/assets/sfx.
 * Everything fails quietly: a missing file or a blocked autoplay never breaks the scene.
 */
type Cue =
  | "knock"
  | "door-open"
  | "door-close"
  | "paper"
  | "typewriter"
  | "stamp"
  | "bell"
  | "pen"
  | "drawer"
  | "lamp-click";
type Ambience = "alley" | "office";

const FILES: Record<Cue, string> = {
  knock: "/assets/sfx/knock.mp3",
  "door-open": "/assets/sfx/door-open.mp3",
  "door-close": "/assets/sfx/door-close.mp3",
  paper: "/assets/sfx/paper.mp3",
  typewriter: "/assets/sfx/typewriter.mp3",
  stamp: "/assets/sfx/stamp.mp3",
  bell: "/assets/sfx/bell.mp3",
  pen: "/assets/sfx/pen.mp3",
  drawer: "/assets/sfx/drawer.mp3",
  "lamp-click": "/assets/sfx/lamp-click.mp3",
};

const VOLUME: Partial<Record<Cue, number>> = { typewriter: 0.45, paper: 0.6, bell: 0.5, pen: 0.6, "lamp-click": 0.5 };

/**
 * Each place is a quiet bed of layers, mixed low so it's felt more than heard.
 * The alley: rain, a far-off city, the neon's buzz. The office: rain on the window,
 * an old house breathing, and a clock that never quite stops.
 */
const BEDS: Record<Ambience, { src: string; vol: number }[]> = {
  alley: [
    { src: "/assets/sfx/alley-rain.mp3", vol: 0.3 },
    { src: "/assets/sfx/alley-city.mp3", vol: 0.1 },
    { src: "/assets/sfx/neon-buzz.mp3", vol: 0.045 },
  ],
  office: [
    { src: "/assets/sfx/office-rain.mp3", vol: 0.12 },
    { src: "/assets/sfx/office-tone.mp3", vol: 0.09 },
    { src: "/assets/sfx/office-room.mp3", vol: 0.06 },
  ],
};

const KEY = "wicket:sound";

class Sound {
  private cache = new Map<string, HTMLAudioElement>();
  private bed: HTMLAudioElement[] = [];
  private bedName: Ambience | null = null;
  enabled = true;

  constructor() {
    if (typeof window !== "undefined") this.enabled = localStorage.getItem(KEY) !== "off";
  }

  private el(src: string) {
    let a = this.cache.get(src);
    if (!a) {
      a = new Audio(src);
      a.preload = "auto";
      this.cache.set(src, a);
    }
    return a;
  }

  play(name: Cue) {
    if (!this.enabled || typeof window === "undefined") return;
    const a = this.el(FILES[name]).cloneNode(true) as HTMLAudioElement;
    a.volume = VOLUME[name] ?? 0.8;
    a.play().catch(() => {});
  }

  ambience(name: Ambience) {
    if (typeof window === "undefined") return;
    this.bedName = name;
    if (!this.enabled) return;
    this.stopAmbience(false);
    const layers = BEDS[name].map(({ src, vol }, i) => {
      const a = this.el(src);
      a.loop = true;
      a.volume = 0;
      // stagger loop points so the seams never line up
      a.currentTime = i * 7.3;
      return { a, vol };
    });
    this.bed = layers.map((l) => l.a);
    const go = () =>
      Promise.all(layers.map(({ a, vol }) => a.play().then(() => this.fade(a, vol, 1400))))
        .catch(() => {
          // Autoplay blocked: start the room the moment the visitor touches anything.
          const once = () => {
            window.removeEventListener("pointerdown", once);
            window.removeEventListener("keydown", once);
            if (this.bedName === name && this.enabled) go();
          };
          window.addEventListener("pointerdown", once, { once: true });
          window.addEventListener("keydown", once, { once: true });
        });
    void go();
  }

  stopAmbience(forget = true) {
    if (forget) this.bedName = null;
    for (const a of this.bed) this.fade(a, 0, 600, () => a.pause());
    this.bed = [];
  }

  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem(KEY, this.enabled ? "on" : "off");
    if (!this.enabled) this.stopAmbience(false);
    else if (this.bedName) this.ambience(this.bedName);
    return this.enabled;
  }

  private fade(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
    const from = a.volume;
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min((t - start) / ms, 1);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) requestAnimationFrame(step);
      else done?.();
    };
    requestAnimationFrame(step);
  }
}

export const sfx = new Sound();

/**
 * The Keeper's voice: ElevenLabs on the server, cached per line. Only fixed lines or a
 * submission's own Keeper lines can be spoken, so the endpoint can't be used as free TTS.
 */
export type VoiceRequest =
  | { line: string }
  | { submissionId: string; token: string; kind: "challenge" | "verdict" | "greeting" };

let voiceEl: HTMLAudioElement | null = null;
export async function speak(req: VoiceRequest) {
  if (!sfx.enabled || typeof window === "undefined") return;
  try {
    const res = await fetch("/api/voice", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(req),
    });
    if (!res.ok) return;
    const url = URL.createObjectURL(await res.blob());
    voiceEl?.pause();
    voiceEl = new Audio(url);
    voiceEl.onended = () => URL.revokeObjectURL(url);
    await voiceEl.play();
  } catch {
    // Subtitles carry the line regardless.
  }
}
export function hush() {
  voiceEl?.pause();
}
