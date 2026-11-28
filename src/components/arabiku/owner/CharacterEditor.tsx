import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SpeakButton } from "@/components/arabiku/SpeakButton";
import { PRESET_CHARACTERS, presetCharacter, resolveAvatar, type Character, type Side } from "@/lib/characters";
import { VOICES, VOICE_GROUPS, VOICE_SAMPLE, isVoiceKey } from "@/lib/voices";
import { adminUploadImage } from "@/lib/levels.functions";
import { cn } from "@/lib/utils";
import { fileToPngBase64 } from "./image-upload";

const SIDE_LABEL: Record<Side, string> = { A: "Tokoh A (pembuka)", B: "Tokoh B (dijawab pelajar)" };

export function CharacterEditor({
  side,
  value,
  password,
  onChange,
}: {
  side: Side;
  value: Character;
  password: string;
  onChange: (c: Character) => void;
}) {
  const upload = useServerFn(adminUploadImage);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const id = `char-${side}`;

  const pickPreset = (key: string) => {
    const p = PRESET_CHARACTERS.find((x) => x.key === key)!;
    // Keep a custom name the owner typed; otherwise take the preset's name and matching voice.
    const current = presetCharacter(value.avatar);
    const nameIsDefault = !value.name.trim() || value.name === current?.name;
    onChange({
      avatar: `preset:${p.key}`,
      name: nameIsDefault ? p.name : value.name,
      voice: nameIsDefault ? p.voice : value.voice,
    });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pilih file gambar (PNG/JPG).");
      return;
    }
    setUploading(true);
    try {
      const base64 = await fileToPngBase64(file);
      const r = await upload({ data: { password, type: "image/png", base64 } });
      if (r.ok) {
        onChange({ ...value, avatar: r.image });
        toast.success("Gambar tokoh terpasang.");
      } else toast.error(r.error);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3 rounded-xl border-2 border-border p-3">
      <p className="text-sm font-bold">{SIDE_LABEL[side]}</p>
      <div className="flex items-center gap-3">
        <img
          src={resolveAvatar(value.avatar, side)}
          alt={value.name || "Tokoh"}
          className="size-24 shrink-0 rounded-xl border-2 border-ink bg-secondary object-contain"
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor={`${id}-name`}>Nama tokoh</Label>
          <Input
            id={`${id}-name`}
            className="h-11 rounded-xl border-2 border-ink"
            maxLength={30}
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
          />
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-bold text-muted-foreground">Pilih karakter bawaan</p>
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-9">
          {PRESET_CHARACTERS.map((p) => {
            const on = value.avatar === `preset:${p.key}`;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => pickPreset(p.key)}
                aria-pressed={on}
                aria-label={`Pakai karakter ${p.name}`}
                title={p.name}
                className={cn(
                  "overflow-hidden rounded-lg border-2 bg-secondary/60",
                  on ? "border-primary ring-2 ring-primary" : "border-ink",
                )}
              >
                <img src={p.src} alt="" loading="lazy" className="aspect-square w-full object-contain" />
                <span className="block truncate px-0.5 pb-0.5 text-[10px] font-bold">{p.name.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
      <Button type="button" variant="sticker" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
        {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />} Unggah gambar tokoh sendiri
      </Button>
      <p className="text-xs text-muted-foreground">Paling bagus PNG berlatar transparan, setengah badan, menghadap depan.</p>

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-voice`}>Suara</Label>
        <div className="flex items-center gap-2">
          <select
            id={`${id}-voice`}
            className="h-11 min-w-0 flex-1 rounded-xl border-2 border-ink bg-card px-3 text-sm font-medium"
            value={value.voice}
            onChange={(e) => {
              if (isVoiceKey(e.target.value)) onChange({ ...value, voice: e.target.value });
            }}
          >
            {VOICE_GROUPS.map((g) => (
              <optgroup key={g} label={g}>
                {VOICES.filter((v) => v.group === g).map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <SpeakButton text={VOICE_SAMPLE} voice={value.voice} label={`Tes suara ${value.name || "tokoh"}`} />
        </div>
      </div>
    </div>
  );
}
