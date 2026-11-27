"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};

export type RecorderState = "idle" | "asking" | "recording" | "done" | "denied" | "unsupported";

const MAX_MS = 3 * 60 * 1000;

/**
 * Microphone capture for the visitor's case.
 * - MediaRecorder for the audio the Keeper (AssemblyAI) will actually transcribe
 * - an analyser for the VU needle
 * - the browser's own speech recognition, when available, to put words on the notepad live
 */
export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [heard, setHeard] = useState("");
  const [interim, setInterim] = useState("");
  const [blob, setBlob] = useState<Blob | null>(null);

  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const started = useRef(0);
  const chunks = useRef<Blob[]>([]);
  const speech = useRef<SpeechRec | null>(null);

  const cleanup = useCallback(() => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    ctx.current?.close().catch(() => {});
    ctx.current = null;
    try {
      speech.current?.stop();
    } catch {}
    speech.current = null;
    setLevel(0);
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stop = useCallback(() => {
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
  }, []);

  const start = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setState("unsupported");
      return;
    }
    setState("asking");
    setBlob(null);
    setHeard("");
    setInterim("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stream.current = s;
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported(m));
      const r = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 48_000 } : undefined);
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        setBlob(new Blob(chunks.current, { type: r.mimeType || "audio/webm" }));
        setState("done");
        cleanup();
      };
      rec.current = r;
      r.start(250);

      // VU needle
      const ac = new AudioContext();
      ctx.current = ac;
      const an = ac.createAnalyser();
      an.fftSize = 512;
      ac.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.fftSize);
      started.current = performance.now();
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
        const ms = performance.now() - started.current;
        setElapsed(ms);
        if (ms > MAX_MS) stop();
        else raf.current = requestAnimationFrame(tick);
      };
      tick();

      // live words, where the browser offers them
      const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
      const SR = W.SpeechRecognition ?? W.webkitSpeechRecognition;
      if (SR) {
        const sr = new SR();
        sr.continuous = true;
        sr.interimResults = true;
        sr.lang = navigator.language || "en-US";
        sr.onresult = (e) => {
          let fin = "";
          let mid = "";
          for (let i = 0; i < e.results.length; i++) {
            const r = e.results[i];
            if (r.isFinal) fin += r[0].transcript + " ";
            else mid += r[0].transcript;
          }
          setHeard(fin.trim());
          setInterim(mid);
        };
        sr.onerror = () => {};
        try {
          sr.start();
          speech.current = sr;
        } catch {}
      }
      setState("recording");
    } catch {
      cleanup();
      setState("denied");
    }
  }, [cleanup, stop]);

  const reset = useCallback(() => {
    cleanup();
    setBlob(null);
    setHeard("");
    setInterim("");
    setElapsed(0);
    setState("idle");
  }, [cleanup]);

  return { state, level, elapsed, heard, interim, blob, start, stop, reset, maxMs: MAX_MS };
}
