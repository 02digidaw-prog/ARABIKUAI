import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronRight, Lock, MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AppHeader, BottomNav } from "@/components/arabiku/AppHeader";
import { PlayerGate } from "@/components/arabiku/PlayerGate";
import { SceneBackground } from "@/components/arabiku/SceneBackground";
import { useGame } from "@/hooks/use-game";
import type { Level } from "@/lib/levels";
import { levelsQuery } from "@/lib/levels-query";
import {
  PASS_SCORE,
  currentLevelId,
  getLevelProgress,
  isLevelUnlocked,
  levelsCompleted,
  type Player,
} from "@/lib/progress";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/peta")({
  head: () => ({
    meta: [
      { title: "Peta Petualangan — Arabiku AI" },
      {
        name: "description",
        content: "Peta petualangan belajar Bahasa Arab: Kampus, Kelas, Kantin, Jalan, Rumah, dan level baru lainnya.",
      },
      { property: "og:title", content: "Peta Petualangan — Arabiku AI" },
      {
        property: "og:description",
        content: "Jelajahi level belajar Bahasa Arab dan buka level baru dengan skor kuis minimal 80.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(levelsQuery),
  component: MapPage,
});

function MapPage() {
  const { player } = useGame();
  const levels = Route.useLoaderData();
  return (
    <PlayerGate player={player}>
      {(p) => <AdventureMap player={p} levels={levels} />}
    </PlayerGate>
  );
}

// Horizontal position (%) of each node along the winding trail.
const NODE_X = [28, 70, 34, 72, 40];
const ROW_H = 150;

const nodeX = (i: number) => NODE_X[i % NODE_X.length]!;

function AdventureMap({ player, levels }: { player: Player; levels: Level[] }) {
  const order = levels.map((l) => l.id);
  const total = levels.length;
  const current = currentLevelId(player, order);
  const [picked, setPicked] = useState<number | undefined>(current);
  const level = levels.find((l) => l.id === picked) ?? levels[0];
  if (!level) {
    return (
      <div className="min-h-screen">
        <AppHeader player={player} />
        <main className="mx-auto max-w-md px-4 py-20 text-center text-muted-foreground">Belum ada level yang diterbitkan.</main>
        <BottomNav />
      </div>
    );
  }
  const selected = level.id;
  const progress = getLevelProgress(player, selected);
  const unlocked = isLevelUnlocked(player, selected, order);
  const done = levelsCompleted(player, order);
  const setSelected = setPicked;

  const height = total * ROW_H;
  const points = levels.map((_, i) => ({ x: nodeX(i), y: i * ROW_H + ROW_H / 2 }));
  const path = points
    .map((pt, i) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = points[i - 1]!;
      const midY = (prev.y + pt.y) / 2;
      return `C ${prev.x} ${midY}, ${pt.x} ${midY}, ${pt.x} ${pt.y}`;
    })
    .join(" ");

  return (
    <div className="min-h-screen">
      <SceneBackground levels={levels} active={selected} />
      <AppHeader player={player} />

      <main className="mx-auto grid max-w-6xl gap-8 px-4 pt-8 pb-52 md:pb-32 lg:grid-cols-[1fr_400px] lg:pb-8">
        <section className="space-y-6">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-card px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <MapPin className="size-3.5 text-primary" /> Peta Petualangan
            </p>
            <h1 className="text-3xl font-extrabold sm:text-4xl">
              Ahlan wa sahlan, <span className="text-primary">{player.name}</span>!
            </h1>
            <div className="flex max-w-sm items-center gap-3">
              <Progress value={total ? (done / total) * 100 : 0} className="h-3 border border-ink" />
              <span className="shrink-0 text-sm font-semibold">
                {done}/{total} level
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl" style={{ height }}>
            <svg
              className="absolute inset-0 h-full w-full"
              viewBox={`0 0 100 ${height}`}
              preserveAspectRatio="none"
              aria-hidden
            >
              <path d={path} fill="none" stroke="var(--ink)" strokeWidth="14" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              <path d={path} fill="none" stroke="var(--card)" strokeWidth="8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              <path
                d={path}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="3"
                strokeDasharray="10 10"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="animate-dash"
              />
            </svg>

            {levels.map((l, i) => {
              const lp = getLevelProgress(player, l.id);
              const open = isLevelUnlocked(player, l.id, order);
              const isSelected = selected === l.id;
              const isCurrent = l.id === current && open && !lp.passed;
              const labelRight = nodeX(i) < 50;
              return (
                <div
                  key={l.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${nodeX(i)}%`, top: i * ROW_H + ROW_H / 2 }}
                >
                  <button
                    type="button"
                    onClick={() => setSelected(l.id)}
                    aria-label={`Level ${l.number}: ${l.title}${open ? "" : " (terkunci)"}`}
                    aria-pressed={isSelected}
                    className={cn(
                      "relative grid size-20 place-items-center rounded-full border-[3px] border-ink font-display text-2xl font-extrabold transition-all duration-300",
                      lp.passed && "bg-gradient-primary text-primary-foreground",
                      !lp.passed && open && "bg-card text-foreground",
                      !open && "bg-muted text-muted-foreground",
                      isSelected ? "scale-110 shadow-[5px_5px_0_0_var(--ink)]" : "shadow-[3px_3px_0_0_var(--ink)] hover:scale-105",
                      isCurrent && "animate-pulse-ring",
                    )}
                  >
                    {lp.passed ? <Check className="size-9" strokeWidth={3} /> : open ? l.number : <Lock className="size-7" />}
                    {lp.passed && (
                      <span className="absolute -right-1 -top-1 flex items-center gap-0.5 rounded-full border-2 border-ink bg-ink px-1.5 py-0.5 text-[10px] font-bold text-ink-foreground">
                        <Star className="size-2.5 fill-primary-glow text-primary-glow" />
                        {lp.bestScore}
                      </span>
                    )}
                  </button>
                  <div
                    className={cn(
                      "absolute top-1/2 w-36 -translate-y-1/2 rounded-xl border-2 border-ink bg-card/95 px-3 py-1.5 backdrop-blur transition-opacity",
                      labelRight ? "left-full ml-4" : "right-full mr-4 text-right",
                      !open && "opacity-70",
                    )}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Level {l.number}</p>
                    <p className="text-sm font-bold leading-tight">{l.title}</p>
                    <p dir="rtl" className={cn("font-arabic text-base leading-snug", !labelRight && "text-right")}>
                      {l.arabic}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <div key={selected} className="card-ink overflow-hidden p-0 animate-in fade-in slide-in-from-bottom-3 duration-500">
            <div className="relative aspect-[16/10] border-b-2 border-ink">
              <img src={level.imageUrl} alt={`Ilustrasi ${level.title}`} width={1536} height={1024} className="h-full w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-full border-2 border-ink bg-card px-3 py-1 text-xs font-bold">
                Level {level.number} / {total}
              </span>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <p dir="rtl" className="font-arabic text-3xl text-primary">
                  {level.arabic}
                </p>
                <h2 className="text-2xl font-extrabold">{level.title}</h2>
                <p className="text-sm text-muted-foreground">{level.tagline}</p>
              </div>
              <ul className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
                <Milestone done={progress.vocabDone} label="Mufrodat" />
                <Milestone done={progress.flashDone} label="Flashcard" />
                <Milestone done={progress.passed} label={progress.bestScore ? `Kuis ${progress.bestScore}` : "Kuis"} />
              </ul>
              {unlocked ? (
                <Button asChild variant="hero" size="xl" className="w-full">
                  <Link to="/level/$levelId" params={{ levelId: String(level.id) }}>
                    {progress.passed ? "Ulangi Level" : progress.vocabDone ? "Lanjutkan" : "Mulai Level"} <ChevronRight />
                  </Link>
                </Button>
              ) : (
                <div className="space-y-2">
                  <Button variant="ink" size="xl" className="w-full" disabled>
                    <Lock /> Terkunci
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    Lulus kuis Level {level.number - 1} dengan skor minimal {PASS_SCORE} untuk membuka level ini.
                  </p>
                </div>
              )}
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile: compact panel for the selected level */}
      <div className="fixed inset-x-0 bottom-[68px] z-30 p-3 md:bottom-0 lg:hidden">
        <div
          key={selected}
          className="card-ink flex items-center gap-3 p-3 animate-in fade-in slide-in-from-bottom-3 duration-300"
        >
          <img
            src={level.imageUrl}
            alt=""
            width={1536}
            height={1024}
            className="size-14 shrink-0 rounded-xl border-2 border-ink object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Level {level.number}</p>
            <p className="truncate font-bold leading-tight">{level.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {unlocked
                ? progress.passed
                  ? `Lulus · skor ${progress.bestScore}`
                  : level.tagline
                : `Lulus Level ${level.number - 1} (skor ≥ ${PASS_SCORE})`}
            </p>
          </div>
          {unlocked ? (
            <Button asChild variant="hero" size="lg" className="shrink-0 px-4">
              <Link to="/level/$levelId" params={{ levelId: String(level.id) }}>
                {progress.passed ? "Ulangi" : "Mulai"} <ChevronRight />
              </Link>
            </Button>
          ) : (
            <Button variant="ink" size="icon" className="size-10 shrink-0" disabled aria-label="Terkunci">
              <Lock />
            </Button>
          )}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}

function Milestone({ done, label }: { done: boolean; label: string }) {
  return (
    <li
      className={cn(
        "rounded-xl border-2 px-2 py-2",
        done ? "border-primary bg-secondary text-secondary-foreground" : "border-border bg-muted text-muted-foreground",
      )}
    >
      {done ? "✓ " : ""}
      {label}
    </li>
  );
}
