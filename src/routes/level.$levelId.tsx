import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Check, Layers, Lightbulb, Lock, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppHeader } from "@/components/arabiku/AppHeader";
import { PlayerGate } from "@/components/arabiku/PlayerGate";
import { SceneBackground } from "@/components/arabiku/SceneBackground";
import {
  FlashcardStage,
  QuizStage,
  SamainStage,
  StoryStage,
} from "@/components/arabiku/stages";
import { useGame } from "@/hooks/use-game";
import type { Level } from "@/lib/levels";
import { levelsQuery } from "@/lib/levels-query";
import { PASS_SCORE, getLevelProgress, isLevelUnlocked, type Player } from "@/lib/progress";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/level/$levelId")({
  loader: async ({ params, context }) => {
    const levels = await context.queryClient.ensureQueryData(levelsQuery);
    const level = levels.find((l) => l.id === Number(params.levelId));
    if (!level) throw notFound();
    return { levels, level };
  },
  head: ({ loaderData }) => {
    const l = loaderData?.level;
    const title = l ? `Level ${l.number}: ${l.title} — Arabiku AI` : "Level tidak ditemukan — Arabiku AI";
    const description = l
      ? `${l.title} (${l.arabic}) — ${l.tagline} Hiwar interaktif, mufrodat, SAMAIN, flashcard, dan kuis.`
      : "Level belajar Bahasa Arab di Arabiku AI.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: LevelPage,
  notFoundComponent: () => (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="card-ink space-y-4 p-8 text-center">
        <h1 className="text-2xl font-extrabold">Level tidak ditemukan</h1>
        <p className="text-muted-foreground">Level ini mungkin sudah dihapus atau belum diterbitkan.</p>
        <Button asChild variant="hero">
          <Link to="/peta">Kembali ke Peta</Link>
        </Button>
      </div>
    </main>
  ),
});

const STAGES = [
  { key: "cerita", label: "Hiwar & Mufrodat", icon: BookOpen },
  { key: "samain", label: "SAMAIN", icon: Lightbulb },
  { key: "flash", label: "Flashcard", icon: Layers },
  { key: "kuis", label: "Kuis", icon: Trophy },
] as const;

function LevelPage() {
  const { level, levels } = Route.useLoaderData();
  const { player, commit, logout } = useGame();
  return (
    <PlayerGate player={player}>
      {(p) => <LevelView key={level.id} level={level} levels={levels} player={p} commit={commit} onLogout={logout} />}
    </PlayerGate>
  );
}

function LevelView({
  level,
  levels,
  player,
  commit,
}: {
  level: Level;
  levels: Level[];
  player: Player;
  commit: (p: Player) => void;
  onLogout: () => void;
}) {
  const [stage, setStage] = useState(0);
  const order = levels.map((l) => l.id);
  const progress = getLevelProgress(player, level.id);
  const unlocked = isLevelUnlocked(player, level.id, order);
  const prevLevel = levels[level.number - 2];
  const nextLevel = levels[level.number];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [stage]);

  const back = (
    <Button asChild variant="ghost" size="icon" aria-label="Kembali ke peta">
      <Link to="/peta">
        <ArrowLeft />
      </Link>
    </Button>
  );

  if (!unlocked) {
    return (
      <div className="min-h-screen">
        <SceneBackground levels={levels} active={level.id} />
        <AppHeader player={player} left={back} />
        <main className="mx-auto grid max-w-md place-items-center px-4 py-20">
          <div className="card-ink space-y-4 p-8 text-center">
            <div className="mx-auto grid size-16 place-items-center rounded-full bg-ink text-ink-foreground">
              <Lock className="size-7" />
            </div>
            <h1 className="text-2xl font-extrabold">Level {level.number} masih terkunci</h1>
            <p className="text-muted-foreground">
              Selesaikan kuis Level {level.number - 1} dengan skor minimal {PASS_SCORE} untuk membuka{" "}
              {level.title}.
            </p>
            {prevLevel && (
              <Button asChild variant="hero" size="xl">
                <Link to="/level/$levelId" params={{ levelId: String(prevLevel.id) }}>
                  Ke Level {level.number - 1}
                </Link>
              </Button>
            )}
          </div>
        </main>
      </div>
    );
  }

  const stageDone = [progress.vocabDone, false, progress.flashDone, progress.passed];
  const go = (i: number) => setStage(Math.max(0, Math.min(STAGES.length - 1, i)));

  return (
    <div className="min-h-screen">
      <SceneBackground levels={levels} active={level.id} />
      <AppHeader player={player} left={back} />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <section className="flex flex-wrap items-end justify-between gap-4 animate-in fade-in slide-in-from-bottom-3 duration-500">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-primary">Level {level.number}</p>
            <h1 className="text-4xl font-extrabold sm:text-5xl">{level.title}</h1>
            <p className="text-muted-foreground">{level.tagline}</p>
          </div>
          <p dir="rtl" className="font-arabic text-4xl text-primary-deep sm:text-5xl">
            {level.arabic}
          </p>
        </section>

        <nav aria-label="Tahapan belajar" className="-mx-4 overflow-x-auto px-4 pb-1">
          <ol className="flex min-w-max gap-2">
            {STAGES.map((s, i) => {
              const Icon = s.icon;
              const active = i === stage;
              return (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-all",
                      active
                        ? "border-ink bg-ink text-ink-foreground shadow-[3px_3px_0_0_var(--primary)]"
                        : "border-border bg-card/90 hover:border-ink",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-5 place-items-center rounded-full text-[10px]",
                        stageDone[i] ? "bg-primary text-primary-foreground" : active ? "bg-ink-foreground/15" : "bg-muted",
                      )}
                    >
                      {stageDone[i] ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                    </span>
                    <Icon className="size-4" />
                    {s.label}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <section
          key={stage}
          className="rounded-3xl border-2 border-ink bg-card/95 p-5 shadow-[6px_6px_0_0_var(--ink)] backdrop-blur animate-in fade-in slide-in-from-bottom-4 duration-500 sm:p-8"
        >
          {stage === 0 && <StoryStage level={level} allLevels={levels} player={player} commit={commit} onDone={() => go(1)} />}
          {stage === 1 && <SamainStage level={level} player={player} onDone={() => go(2)} />}
          {stage === 2 && <FlashcardStage level={level} player={player} commit={commit} onDone={() => go(3)} />}
          {stage === 3 && <QuizStage level={level} nextLevel={nextLevel} player={player} commit={commit} />}
        </section>
      </main>
    </div>
  );
}
