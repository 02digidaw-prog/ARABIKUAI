import { useState } from "react";
import { Loader2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { speakArabic } from "@/lib/speech";
import { cn } from "@/lib/utils";

export function SpeakButton({
  text,
  className,
  label = "Dengarkan pelafalan",
  tone = "light",
  voice,
}: {
  text: string;
  className?: string;
  label?: string;
  tone?: "light" | "dark";
  /** Character voice key; defaults to the standard voice. */
  voice?: string;
}) {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");

  const onClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (state === "loading") return;
    setState("loading");
    try {
      await speakArabic(text, () => setState("idle"), voice);
      setState((s) => (s === "loading" ? "playing" : s));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Suara tidak dapat diputar.");
      setState("idle");
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full border-2 transition-all active:scale-90",
        tone === "light"
          ? "border-ink bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground"
          : "border-ink-foreground/30 bg-ink-foreground/10 text-ink-foreground hover:bg-primary",
        state === "playing" && "animate-pulse-ring bg-primary text-primary-foreground",
        className,
      )}
    >
      {state === "loading" ? <Loader2 className="size-4 animate-spin" /> : <Volume2 className="size-4" />}
    </button>
  );
}
