// Lesson content types and helpers. The content itself lives in the `levels` table and is
// edited by the owner in Ruang Pemilik.
import kampusImg from "@/assets/level-kampus.jpg";
import kelasImg from "@/assets/level-kelas.jpg";
import kantinImg from "@/assets/level-kantin.jpg";
import jalanImg from "@/assets/level-jalan.jpg";
import rumahImg from "@/assets/level-rumah.jpg";
import { normalizeCast, type Cast } from "./characters";

export type SamainOption = { word: string; story: string };
export type Vocab = { ar: string; latin: string; meaning: string; emoji: string; samain: SamainOption[] };
export type DialogLine = { speaker: "A" | "B"; ar: string; id: string };

/** A level as stored in the database. `id` is stable (used in links and saved progress). */
export type LevelData = {
  id: number;
  position: number;
  published: boolean;
  title: string;
  arabic: string;
  tagline: string;
  intro: string;
  /** "preset:<key>", "upload:<file>" or an https URL. */
  image: string;
  vocab: Vocab[];
  dialog: DialogLine[];
  /** Tokoh A and Tokoh B: name, picture and voice. */
  characters: Cast;
};

/** A published level as learners see it: `number` is its 1-based place on the map. */
export type Level = LevelData & { number: number; imageUrl: string };

export const PRESET_BACKGROUNDS = [
  { key: "kampus", label: "Kampus", src: kampusImg },
  { key: "kelas", label: "Kelas", src: kelasImg },
  { key: "kantin", label: "Kantin", src: kantinImg },
  { key: "jalan", label: "Jalan", src: jalanImg },
  { key: "rumah", label: "Rumah", src: rumahImg },
] as const;

/** Turns a stored image value into a URL the browser can show. */
export function resolveImage(image: string): string {
  if (image.startsWith("preset:")) {
    const key = image.slice(7);
    return PRESET_BACKGROUNDS.find((p) => p.key === key)?.src ?? kampusImg;
  }
  if (image.startsWith("upload:")) return `/api/public/level-image?path=${encodeURIComponent(image.slice(7))}`;
  if (image.startsWith("https://")) return image;
  return kampusImg;
}

/** Orders published levels and numbers them for the map. */
export function toLevels(rows: LevelData[]): Level[] {
  return [...rows]
    .sort((a, b) => a.position - b.position)
    .map((r, i) => ({ ...r, characters: normalizeCast(r.characters), number: i + 1, imageUrl: resolveImage(r.image) }));
}

export const MIN_VOCAB_TO_PUBLISH = 4;
export const MIN_DIALOG_TO_PUBLISH = 2;

/** Reasons a level cannot be shown to learners yet (empty list = ready to publish). */
export function publishProblems(level: Pick<LevelData, "title" | "vocab" | "dialog">): string[] {
  const out: string[] = [];
  if (!level.title.trim()) out.push("Judul level belum diisi.");
  const vocab = level.vocab.filter((v) => v.ar.trim() && v.meaning.trim());
  if (vocab.length < MIN_VOCAB_TO_PUBLISH) out.push(`Minimal ${MIN_VOCAB_TO_PUBLISH} mufrodat lengkap (Arab + arti).`);
  const dialog = level.dialog.filter((d) => d.ar.trim());
  if (dialog.length < MIN_DIALOG_TO_PUBLISH) out.push(`Minimal ${MIN_DIALOG_TO_PUBLISH} baris hiwar.`);
  return out;
}

export function emptyVocab(): Vocab {
  return { ar: "", latin: "", meaning: "", emoji: "📌", samain: [{ word: "", story: "" }] };
}
