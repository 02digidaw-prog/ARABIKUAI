// Character voice profiles for Arabic speech. Shared by the editor, the learner pages and /api/tts.
export const VOICES = [
  { key: "anak-laki", label: "Anak Laki-laki", group: "Anak-anak", voiceName: "Fenrir", style: "in the voice of a cheerful, playful 8-year-old boy, light and bouncy" },
  { key: "anak-perempuan", label: "Anak Perempuan", group: "Anak-anak", voiceName: "Leda", style: "in the voice of a cute, cheerful 7-year-old girl, bright and sweet" },
  { key: "pria-muda-ceria", label: "Pria Muda 1 (Ceria)", group: "Muda", voiceName: "Puck", style: "like a friendly, upbeat young university student" },
  { key: "pria-muda-tegas", label: "Pria Muda 2 (Tegas)", group: "Muda", voiceName: "Orus", style: "like a confident, firm young man" },
  { key: "wanita-muda-lincah", label: "Wanita Muda 1 (Lincah)", group: "Muda", voiceName: "Laomedeia", style: "like a lively, cheerful young woman" },
  { key: "wanita-muda-tenang", label: "Wanita Muda 2 (Tenang)", group: "Muda", voiceName: "Kore", style: "like a calm, friendly young woman" },
  { key: "pria-dewasa", label: "Pria Dewasa (Berwibawa)", group: "Dewasa", voiceName: "Charon", style: "like a wise, authoritative middle-aged lecturer" },
  { key: "wanita-dewasa", label: "Wanita Dewasa (Ibu)", group: "Dewasa", voiceName: "Gacrux", style: "like a warm, caring mother" },
  { key: "kakek", label: "Kakek (Dalam)", group: "Lansia", voiceName: "Algenib", style: "like a gentle elderly grandfather, slow, deep and slightly raspy" },
  { key: "nenek", label: "Nenek (Lembut)", group: "Lansia", voiceName: "Vindemiatrix", style: "like a gentle, soft-spoken elderly grandmother, slow and kind" },
] as const;

export type VoiceKey = (typeof VOICES)[number]["key"];
export type Voice = (typeof VOICES)[number];

export const VOICE_KEYS = VOICES.map((v) => v.key) as [VoiceKey, ...VoiceKey[]];

/** Voice used for single words (mufrodat, kuis) and anything without a character. */
export const DEFAULT_VOICE: VoiceKey = "wanita-muda-tenang";

export const VOICE_GROUPS = [...new Set(VOICES.map((v) => v.group))];

export function isVoiceKey(v: unknown): v is VoiceKey {
  return typeof v === "string" && VOICES.some((x) => x.key === v);
}

export function getVoice(key: string | undefined): Voice {
  return VOICES.find((v) => v.key === key) ?? VOICES.find((v) => v.key === DEFAULT_VOICE)!;
}

/** Short Arabic sentence the owner can play to hear a voice. */
export const VOICE_SAMPLE = "السَّلَامُ عَلَيْكُمْ، كَيْفَ حَالُكَ؟";
