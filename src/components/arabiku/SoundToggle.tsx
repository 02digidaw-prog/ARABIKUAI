import { Volume2, VolumeX } from "lucide-react";
import { setSfxMuted, useSfxMuted } from "@/lib/sfx";
import { cn } from "@/lib/utils";

/** Mutes game sound effects only (Arabic pronunciation keeps playing). */
export function SoundToggle({ className }: { className?: string }) {
  const muted = useSfxMuted();
  return (
    <button
      type="button"
      onClick={() => setSfxMuted(!muted)}
      aria-label={muted ? "Nyalakan efek suara" : "Matikan efek suara"}
      aria-pressed={muted}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-card px-3 py-1 text-xs font-semibold shadow-[2px_2px_0_0_var(--ink)]",
        className,
      )}
    >
      {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      {muted ? "Efek suara mati" : "Efek suara"}
    </button>
  );
}
