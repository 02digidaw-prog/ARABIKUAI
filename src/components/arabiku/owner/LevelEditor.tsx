import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowLeft, ArrowUp, ImagePlus, Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SpeakButton } from "@/components/arabiku/SpeakButton";
import {
  PRESET_BACKGROUNDS,
  emptyVocab,
  publishProblems,
  resolveImage,
  type DialogLine,
  type LevelData,
  type Vocab,
} from "@/lib/levels";
import { adminSaveLevel, adminUploadImage } from "@/lib/levels.functions";
import { cn } from "@/lib/utils";
import { fileToJpegBase64 } from "./image-upload";
import { CharacterEditor } from "./CharacterEditor";
import { DEFAULT_CAST, normalizeCast, type Character, type Side } from "@/lib/characters";

type Draft = Omit<LevelData, "id" | "position"> & { id?: number };

function blankLevel(): Draft {
  return {
    published: false,
    title: "",
    arabic: "",
    tagline: "",
    intro: "",
    image: "preset:kampus",
    vocab: [emptyVocab(), emptyVocab(), emptyVocab(), emptyVocab()],
    dialog: [
      { speaker: "A", ar: "", id: "" },
      { speaker: "B", ar: "", id: "" },
    ],
    characters: structuredClone(DEFAULT_CAST),
  };
}

function move<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

const field = "h-11 rounded-xl border-2 border-ink";

export function LevelEditor({
  password,
  initial,
  onSaved,
  onCancel,
}: {
  password: string;
  initial: LevelData | null;
  onSaved: (level: LevelData) => void;
  onCancel: () => void;
}) {
  const save = useServerFn(adminSaveLevel);
  const upload = useServerFn(adminUploadImage);
  const [draft, setDraft] = useState<Draft>(() =>
    initial ? { ...structuredClone(initial), characters: normalizeCast(initial.characters) } : blankLevel(),
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const problems = publishProblems(draft);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const setLine = (i: number, patch: Partial<DialogLine>) =>
    set("dialog", draft.dialog.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const setChar = (side: Side, c: Character) => set("characters", { ...draft.characters, [side]: c });
  const cast = draft.characters;
  const setVocab = (i: number, patch: Partial<Vocab>) =>
    set("vocab", draft.vocab.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pilih file gambar (JPG/PNG).");
      return;
    }
    setUploading(true);
    try {
      const base64 = await fileToJpegBase64(file);
      const r = await upload({ data: { password, type: "image/jpeg", base64 } });
      if (r.ok) {
        set("image", r.image);
        toast.success("Latar baru terpasang.");
      } else toast.error(r.error);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = async () => {
    setSaving(true);
    try {
      const r = await save({ data: { password, level: draft } });
      if (r.ok) {
        toast.success(draft.published ? "Level tersimpan dan tampil untuk pelajar." : "Level tersimpan sebagai draf.");
        onSaved(r.level);
      } else toast.error(r.error);
    } catch {
      toast.error("Gagal menyimpan. Periksa isian lalu coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={onCancel} aria-label="Kembali ke daftar level">
          <ArrowLeft />
        </Button>
        <h2 className="text-2xl font-extrabold">{initial ? `Edit: ${initial.title || "Level"}` : "Buat Level Baru"}</h2>
      </div>

      {/* Info */}
      <section className="card-ink space-y-4 p-5">
        <h3 className="text-lg font-bold">1. Info Level</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="lv-title">Judul (Indonesia)</Label>
            <Input id="lv-title" className={field} maxLength={60} placeholder="Di Pasar" value={draft.title} onChange={(e) => set("title", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lv-ar">Judul (Arab)</Label>
            <Input id="lv-ar" dir="rtl" className={cn(field, "font-arabic text-lg")} maxLength={80} placeholder="فِي السُّوْقِ" value={draft.arabic} onChange={(e) => set("arabic", e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lv-tag">Kalimat singkat</Label>
          <Input id="lv-tag" className={field} maxLength={140} placeholder="Belanja dan tawar-menawar." value={draft.tagline} onChange={(e) => set("tagline", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lv-intro">Pengantar</Label>
          <Textarea id="lv-intro" className="rounded-xl border-2 border-ink" maxLength={800} rows={3} value={draft.intro} onChange={(e) => set("intro", e.target.value)} />
        </div>
      </section>

      {/* Background */}
      <section className="card-ink space-y-4 p-5">
        <h3 className="text-lg font-bold">2. Latar Tempat</h3>
        <img src={resolveImage(draft.image)} alt="Latar terpilih" className="aspect-[16/9] w-full rounded-xl border-2 border-ink object-cover" />
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {PRESET_BACKGROUNDS.map((p) => {
            const on = draft.image === `preset:${p.key}`;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => set("image", `preset:${p.key}`)}
                aria-pressed={on}
                className={cn("overflow-hidden rounded-xl border-2 text-xs font-bold", on ? "border-primary ring-2 ring-primary" : "border-ink")}
              >
                <img src={p.src} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
                <span className="block py-1">{p.label}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
          <Button type="button" variant="sticker" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />} Unggah gambar sendiri
          </Button>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!/^https:\/\/\S+$/.test(urlInput.trim())) {
              toast.error("Tautan harus diawali https://");
              return;
            }
            set("image", urlInput.trim());
            setUrlInput("");
          }}
        >
          <Input className={field} placeholder="…atau tempel tautan gambar (https://…)" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} />
          <Button type="submit" variant="sticker">Pakai</Button>
        </form>
        <p className="text-xs text-muted-foreground">Gambar dari Google Flow / Nano Banana bisa langsung diunggah. Ukurannya otomatis diperkecil.</p>
      </section>

      {/* Characters */}
      <section className="card-ink space-y-4 p-5">
        <div>
          <h3 className="text-lg font-bold">3. Tokoh & Suara</h3>
          <p className="text-sm text-muted-foreground">Pilih karakter bawaan atau unggah sendiri, lalu pilih suaranya. Suara Arab dibuat otomatis dari teks hiwar.</p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {(["A", "B"] as const).map((side) => (
            <CharacterEditor key={side} side={side} value={cast[side]} password={password} onChange={(c) => setChar(side, c)} />
          ))}
        </div>
      </section>

      {/* Dialog */}
      <section className="card-ink space-y-4 p-5">
        <div>
          <h3 className="text-lg font-bold">4. Hiwar (Percakapan)</h3>
          <p className="text-sm text-muted-foreground">Baris {cast.B.name || "Tokoh B"} menjadi tantangan: pelajar memilih balasan yang tepat.</p>
        </div>
        <ol className="space-y-3">
          {draft.dialog.map((l, i) => (
            <li key={i} className="space-y-2 rounded-xl border-2 border-border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold">#{i + 1}</span>
                {(["A", "B"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setLine(i, { speaker: s })}
                    aria-pressed={l.speaker === s}
                    className={cn("rounded-full border-2 border-ink px-3 py-0.5 text-xs font-bold", l.speaker === s ? "bg-primary text-primary-foreground" : "bg-card")}
                  >
                    {cast[s].name || `Tokoh ${s}`}
                  </button>
                ))}
                <span className="ml-auto flex items-center gap-1">
                  {l.ar.trim() && <SpeakButton text={l.ar} voice={cast[l.speaker].voice} />}
                  <Button type="button" variant="ghost" size="icon" aria-label="Naikkan baris" onClick={() => set("dialog", move(draft.dialog, i, -1))}><ArrowUp /></Button>
                  <Button type="button" variant="ghost" size="icon" aria-label="Turunkan baris" onClick={() => set("dialog", move(draft.dialog, i, 1))}><ArrowDown /></Button>
                  <Button type="button" variant="ghost" size="icon" aria-label="Hapus baris" onClick={() => set("dialog", draft.dialog.filter((_, j) => j !== i))}><Trash2 /></Button>
                </span>
              </div>
              <Input dir="rtl" className={cn(field, "font-arabic text-lg")} maxLength={240} placeholder="Kalimat Arab" value={l.ar} onChange={(e) => setLine(i, { ar: e.target.value })} />
              <Input className={field} maxLength={240} placeholder="Arti (Indonesia)" value={l.id} onChange={(e) => setLine(i, { id: e.target.value })} />
            </li>
          ))}
        </ol>
        <Button
          type="button"
          variant="sticker"
          disabled={draft.dialog.length >= 30}
          onClick={() => set("dialog", [...draft.dialog, { speaker: draft.dialog.at(-1)?.speaker === "A" ? "B" : "A", ar: "", id: "" }])}
        >
          <Plus /> Tambah baris
        </Button>
      </section>

      {/* Vocab */}
      <section className="card-ink space-y-4 p-5">
        <div>
          <h3 className="text-lg font-bold">5. Mufrodat & Pilihan SAMAIN</h3>
          <p className="text-sm text-muted-foreground">Kata mirip SAMAIN muncul sebagai pilihan untuk pelajar.</p>
        </div>
        <ol className="space-y-3">
          {draft.vocab.map((v, i) => (
            <li key={i} className="space-y-2 rounded-xl border-2 border-border p-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">#{i + 1}</span>
                <span className="ml-auto flex items-center gap-1">
                  {v.ar.trim() && <SpeakButton text={v.ar} />}
                  <Button type="button" variant="ghost" size="icon" aria-label="Naikkan mufrodat" onClick={() => set("vocab", move(draft.vocab, i, -1))}><ArrowUp /></Button>
                  <Button type="button" variant="ghost" size="icon" aria-label="Turunkan mufrodat" onClick={() => set("vocab", move(draft.vocab, i, 1))}><ArrowDown /></Button>
                  <Button type="button" variant="ghost" size="icon" aria-label="Hapus mufrodat" onClick={() => set("vocab", draft.vocab.filter((_, j) => j !== i))}><Trash2 /></Button>
                </span>
              </div>
              <div className="grid grid-cols-[4rem_1fr] gap-2 sm:grid-cols-[4rem_1fr_1fr_1fr]">
                <Input aria-label="Emoji" className={cn(field, "text-center text-xl")} maxLength={16} value={v.emoji} onChange={(e) => setVocab(i, { emoji: e.target.value })} />
                <Input aria-label="Kata Arab" dir="rtl" className={cn(field, "font-arabic text-lg")} maxLength={80} placeholder="Arab" value={v.ar} onChange={(e) => setVocab(i, { ar: e.target.value })} />
                <Input aria-label="Cara baca" className={cn(field, "col-span-2 sm:col-span-1")} maxLength={60} placeholder="Cara baca (latin)" value={v.latin} onChange={(e) => setVocab(i, { latin: e.target.value })} />
                <Input aria-label="Arti" className={cn(field, "col-span-2 sm:col-span-1")} maxLength={60} placeholder="Arti" value={v.meaning} onChange={(e) => setVocab(i, { meaning: e.target.value })} />
              </div>
              <div className="space-y-2 rounded-lg bg-secondary/60 p-2">
                <p className="text-xs font-bold text-secondary-foreground">💡 Pilihan SAMAIN</p>
                {v.samain.map((s, k) => (
                  <div key={k} className="flex gap-2">
                    <Input aria-label="Kata mirip" className="h-9 w-32 shrink-0 rounded-lg border-2 border-ink bg-card" maxLength={40} placeholder="Kata mirip" value={s.word}
                      onChange={(e) => setVocab(i, { samain: v.samain.map((o, m) => (m === k ? { ...o, word: e.target.value } : o)) })} />
                    <Input aria-label="Cerita pengingat" className="h-9 rounded-lg border-2 border-ink bg-card" maxLength={140} placeholder="Cerita pengingat" value={s.story}
                      onChange={(e) => setVocab(i, { samain: v.samain.map((o, m) => (m === k ? { ...o, story: e.target.value } : o)) })} />
                    <Button type="button" variant="ghost" size="icon" className="size-9 shrink-0" aria-label="Hapus pilihan SAMAIN"
                      onClick={() => setVocab(i, { samain: v.samain.filter((_, m) => m !== k) })}><X /></Button>
                  </div>
                ))}
                {v.samain.length < 4 && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setVocab(i, { samain: [...v.samain, { word: "", story: "" }] })}>
                    <Plus /> Tambah pilihan
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ol>
        <Button type="button" variant="sticker" disabled={draft.vocab.length >= 40} onClick={() => set("vocab", [...draft.vocab, emptyVocab()])}>
          <Plus /> Tambah mufrodat
        </Button>
      </section>

      {/* Publish bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-card p-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-bold">
            <Switch checked={draft.published} onCheckedChange={(v) => set("published", v)} aria-label="Tampilkan untuk pelajar" />
            {draft.published ? "Tampil untuk pelajar" : "Draf (tersembunyi)"}
          </label>
          {draft.published && problems.length > 0 && (
            <p className="text-xs font-medium text-destructive">{problems.join(" ")}</p>
          )}
          <Button className="ml-auto" variant="hero" size="lg" onClick={() => void submit()} disabled={saving || (draft.published && problems.length > 0)}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />} Simpan
          </Button>
        </div>
      </div>
    </div>
  );
}
