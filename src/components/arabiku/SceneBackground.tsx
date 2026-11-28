import type { Level } from "@/lib/levels";
import { cn } from "@/lib/utils";

/** Full-screen themed backdrop that cross-fades to the active level's place. */
export function SceneBackground({ levels, active }: { levels: Level[]; active: number | undefined }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      {levels.map((l) => (
        <img
          key={l.id}
          src={l.imageUrl}
          alt=""
          width={1536}
          height={1024}
          loading={l.id === active ? "eager" : "lazy"}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-out",
            l.id === active ? "scale-100 opacity-100" : "scale-110 opacity-0",
          )}
        />
      ))}
      <div className="absolute inset-0 bg-veil" />
      <div className="absolute inset-0 bg-pattern opacity-40" />
    </div>
  );
}
