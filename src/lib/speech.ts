// Plays Arabic pronunciation. Audio clips are cached per voice + text for this browser session.
import { DEFAULT_VOICE } from "./voices";

const urlCache = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();
let current: HTMLAudioElement | null = null;

async function fetchClip(text: string, voice: string): Promise<string> {
  const key = `${voice}|${text}`;
  const cached = urlCache.get(key);
  if (cached) return cached;
  const pending = inflight.get(key);
  if (pending) return pending;
  const p = (async () => {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(err?.error ?? "Suara tidak dapat diputar.");
    }
    const url = URL.createObjectURL(await res.blob());
    urlCache.set(key, url);
    return url;
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

function browserSpeak(text: string, onEndRef?: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
  if (!voice) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.onend = () => onEndRef?.();
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.8;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}

export async function speakArabic(text: string, onEnd?: () => void, voice: string = DEFAULT_VOICE): Promise<void> {
  try {
    const url = await fetchClip(text, voice);
    current?.pause();
    const audio = new Audio(url);
    current = audio;
    audio.onended = () => onEnd?.();
    await audio.play();
  } catch (e) {
    if (browserSpeak(text, onEnd)) return;
    throw e;
  }
}
