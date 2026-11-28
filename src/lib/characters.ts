// Level characters (Tokoh A and Tokoh B): name, sticker picture and voice.
import ahmadImg from "@/assets/char-ahmad.webp";
import fatimahImg from "@/assets/char-fatimah.webp";
import zaidImg from "@/assets/char-zaid.webp";
import maryamImg from "@/assets/char-maryam.webp";
import ustadzImg from "@/assets/char-ustadz.webp";
import ummiImg from "@/assets/char-ummi.webp";
import kakekImg from "@/assets/char-kakek.webp";
import aliImg from "@/assets/char-ali.webp";
import zahraImg from "@/assets/char-zahra.webp";
import { isVoiceKey, type VoiceKey } from "./voices";

export type Character = {
  name: string;
  /** "preset:<key>", "upload:<file>" or an https URL. */
  avatar: string;
  voice: VoiceKey;
};
export type Cast = { A: Character; B: Character };
export type Side = keyof Cast;

export const PRESET_CHARACTERS: { key: string; name: string; src: string; voice: VoiceKey }[] = [
  { key: "ahmad", name: "Ahmad", src: ahmadImg, voice: "pria-muda-ceria" },
  { key: "fatimah", name: "Fatimah", src: fatimahImg, voice: "wanita-muda-tenang" },
  { key: "zaid", name: "Zaid", src: zaidImg, voice: "pria-muda-tegas" },
  { key: "maryam", name: "Maryam", src: maryamImg, voice: "wanita-muda-lincah" },
  { key: "ustadz", name: "Ustadz Hasan", src: ustadzImg, voice: "pria-dewasa" },
  { key: "ummi", name: "Ummi Aisyah", src: ummiImg, voice: "wanita-dewasa" },
  { key: "kakek", name: "Kakek Umar", src: kakekImg, voice: "kakek" },
  { key: "ali", name: "Ali", src: aliImg, voice: "anak-laki" },
  { key: "zahra", name: "Zahra", src: zahraImg, voice: "anak-perempuan" },
];

export const DEFAULT_CAST: Cast = {
  A: { name: "Ahmad", avatar: "preset:ahmad", voice: "pria-muda-ceria" },
  B: { name: "Fatimah", avatar: "preset:fatimah", voice: "wanita-muda-tenang" },
};

export function presetCharacter(avatar: string) {
  return avatar.startsWith("preset:") ? PRESET_CHARACTERS.find((p) => p.key === avatar.slice(7)) : undefined;
}

/** Turns a stored avatar value into a URL the browser can show. */
export function resolveAvatar(avatar: string, side: Side = "A"): string {
  const preset = presetCharacter(avatar);
  if (preset) return preset.src;
  if (avatar.startsWith("upload:")) return `/api/public/level-image?path=${encodeURIComponent(avatar.slice(7))}`;
  if (avatar.startsWith("https://")) return avatar;
  return side === "A" ? ahmadImg : fatimahImg;
}

function normalizeOne(raw: unknown, fallback: Character): Character {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof Character, unknown>>;
  return {
    name: typeof r.name === "string" && r.name.trim() ? r.name : fallback.name,
    avatar: typeof r.avatar === "string" && r.avatar ? r.avatar : fallback.avatar,
    voice: isVoiceKey(r.voice) ? r.voice : fallback.voice,
  };
}

/** Fills in anything missing so every level always has two complete characters. */
export function normalizeCast(raw: unknown): Cast {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { A: normalizeOne(r["A"], DEFAULT_CAST.A), B: normalizeOne(r["B"], DEFAULT_CAST.B) };
}

