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

const FILES: Record<Cue | Ambience, string> = {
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
  alley: "/assets/sfx/alley-rain.mp3",
  office: "/assets/sfx/office-room.mp3",
};

const VOLUME: Partial<Record<Cue | Ambience, number>> = {
  alley: 0.45,
  office: 0.3,
  typewriter: 0.5,
  paper: 0.7,
};

const KEY = "wicket:sound";

class Sound {
  private cache = new Map<string, HTMLAudioElement>();
  private bed: HTMLAudioElement | null = null;
  private bedName: Ambience | null = null;
  enabled = true;

  constructor() {
    if (typeof window !== "undefined") this.enabled = localStorage.getItem(KEY) !== "off";
  }

  private el(name: Cue | Ambience) {
    let a = this.cache.get(name);
    if (!a) {
      a = new Audio(FILES[name]);
      a.preload = "auto";
      this.cache.set(name, a);
    }
    return a;
  }

  play(name: Cue) {
    if (!this.enabled || typeof window === "undefined") return;
    const a = this.el(name).cloneNode(true) as HTMLAudioElement;
    a.volume = VOLUME[name] ?? 0.85;
    a.play().catch(() => {});
  }

  ambience(name: Ambience) {
    if (typeof window === "undefined") return;
    this.bedName = name;
    if (!this.enabled) return;
    this.stopAmbience(false);
    const a = this.el(name);
    a.loop = true;
    a.volume = 0;
    const go = () =>
      a
        .play()
        .then(() => this.fade(a, VOLUME[name] ?? 0.4, 900))
        .catch(() => {
          // Autoplay blocked: start the room the moment the visitor touches anything.
          const once = () => {
            window.removeEventListener("pointerdown", once);
            window.removeEventListener("keydown", once);
            if (this.bed === a && this.enabled) go();
          };
          window.addEventListener("pointerdown", once, { once: true });
          window.addEventListener("keydown", once, { once: true });
        });
    go();
    this.bed = a;
  }

  stopAmbience(forget = true) {
    const a = this.bed;
    if (forget) this.bedName = null;
    if (!a) return;
    this.fade(a, 0, 500, () => a.pause());
    this.bed = null;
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
      a.volume = from + (to - from) * k;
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
