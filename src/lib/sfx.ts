// Game sound effects synthesised with the Web Audio API (no audio files).
import { useSyncExternalStore } from "react";

const KEY = "arabiku-sfx-muted";
const listeners = new Set<() => void>();
let ctx: AudioContext | null = null;

export function isSfxMuted(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(KEY) === "1";
}
export function setSfxMuted(muted: boolean) {
  window.localStorage.setItem(KEY, muted ? "1" : "0");
  listeners.forEach((l) => l());
}
export function useSfxMuted(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    isSfxMuted,
    () => false,
  );
}

function audio(): AudioContext | null {
  if (typeof window === "undefined" || isSfxMuted()) return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.18, slideTo?: number) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sfx = {
  /** Right answer: rising C-E-G-C chime. */
  correct() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.07, 0.25, "triangle", 0.16));
  },
  /** Wrong answer: soft low double bonk. */
  wrong() {
    tone(220, 0, 0.18, "sine", 0.2, 160);
    tone(180, 0.16, 0.22, "sine", 0.18, 120);
  },
  /** Card flip / tap. */
  flip() {
    tone(900, 0, 0.08, "triangle", 0.08, 500);
  },
  /** Level passed: short victory fanfare. */
  win() {
    const notes: [number, number, number][] = [
      [523.25, 0, 0.15], [523.25, 0.15, 0.15], [523.25, 0.3, 0.15], [659.25, 0.45, 0.3],
      [587.33, 0.75, 0.15], [659.25, 0.9, 0.15], [783.99, 1.05, 0.6],
    ];
    notes.forEach(([f, s, d]) => {
      tone(f, s, d, "square", 0.07);
      tone(f / 2, s, d, "triangle", 0.1);
    });
  },
};
