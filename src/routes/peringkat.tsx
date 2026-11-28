import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { leaderboardQuery } from "@/lib/leaderboard-query";
import { Crown, Loader2, Medal, Trophy } from "lucide-react";
import { AppHeader, BottomNav } from "@/components/arabiku/AppHeader";
import { PlayerGate } from "@/components/arabiku/PlayerGate";
import { useGame } from "@/hooks/use-game";
import { type PublicRankRow } from "@/lib/players.functions";
import { pointsToNextRank, type Player } from "@/lib/progress";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/peringkat")({
  head: () => ({
    meta: [
      { title: "Papan Peringkat — Arabiku AI" },
      { name: "description", content: "Lihat siapa pembelajar Bahasa Arab dengan poin tertinggi di Arabiku AI." },
      { property: "og:title", content: "Papan Peringkat — Arabiku AI" },
      { property: "og:description", content: "Klasemen pembelajar Bahasa Arab paling bersemangat." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RankPage,
});

function RankPage() {
  const { player } = useGame();
  return <PlayerGate player={player}>{(p) => <RankView player={p} />}</PlayerGate>;
}

function RankView({ player }: { player: Player }) {
  const { data, isLoading } = useQuery({ ...leaderboardQuery, refetchOnMount: "always" });
  const rows = data?.players ?? [];
  const myIndex = rows.findIndex((r) => r.id === player.id);
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);
  const above = myIndex > 0 ? rows[myIndex - 1]! : null;

  return (
    <div className="min-h-screen bg-pattern">
      <AppHeader player={player} />
      <main className="mx-auto max-w-2xl space-y-6 px-4 pt-8 pb-48 md:pb-32">
        <div className="space-y-2 text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-card px-3 py-1 text-xs font-bold uppercase tracking-wider">
            <Trophy className="size-3.5 text-primary" /> Papan Peringkat
          </p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Para Juara Bahasa Arab</h1>
          <p className="text-muted-foreground">Kumpulkan poin dari setiap level untuk naik peringkat.</p>
        </div>

        {isLoading ? (
          <div className="grid place-items-center py-16"><Loader2 className="size-8 animate-spin text-primary" /></div>
        ) : rows.length === 0 ? (
          <p className="card-ink p-6 text-center">Belum ada pembelajar. Jadilah yang pertama!</p>
        ) : (
          <>
            <Podium rows={top3} meId={player.id} />
            {rest.length > 0 && (
              <ol className="card-ink divide-y-2 divide-border overflow-hidden p-0">
                {rest.map((r, i) => (
                  <RankRow key={r.id} row={r} rank={i + 4} me={r.id === player.id} />
                ))}
              </ol>
            )}
          </>
        )}
      </main>

      {!isLoading && (
        <div className="fixed inset-x-0 bottom-[68px] z-30 p-3 md:bottom-0">
          <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border-2 border-ink bg-ink p-4 text-ink-foreground shadow-[4px_4px_0_0_var(--primary)]">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary font-display text-xl font-extrabold text-primary-foreground">
              {myIndex >= 0 ? `#${myIndex + 1}` : "–"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">
                Kamu di peringkat {myIndex >= 0 ? `#${myIndex + 1}` : "-"} dari {rows.length}
              </p>
              <p className="text-sm text-ink-foreground/75">
                {player.points.toLocaleString("id-ID")} poin ·{" "}
                {myIndex === 0
                  ? "Pertahankan posisi teratas! 👑"
                  : above
                    ? `Butuh ${pointsToNextRank(player.points, above.points)} poin lagi untuk menyalip ${above.name}`
                    : "Selesaikan level untuk masuk klasemen"}
              </p>
            </div>
          </div>
        </div>
      )}
      <BottomNav />
    </div>
  );
}

const PODIUM = [
  { place: 2, h: "h-24", color: "bg-muted", label: "Perak" },
  { place: 1, h: "h-32", color: "bg-primary text-primary-foreground", label: "Emas" },
  { place: 3, h: "h-16", color: "bg-secondary", label: "Perunggu" },
];

function Podium({ rows, meId }: { rows: PublicRankRow[]; meId: string }) {
  return (
    <div className="grid grid-cols-3 items-end gap-3 pt-4">
      {PODIUM.map(({ place, h, color, label }) => {
        const r = rows[place - 1];
        return (
          <div key={place} className="flex flex-col items-center gap-2 text-center">
            {r ? (
              <>
                {place === 1 ? <Crown className="size-7 fill-primary-glow text-primary" /> : <Medal className="size-6 text-primary" />}
                <span className={cn("grid size-14 place-items-center rounded-full border-2 border-ink bg-card font-display text-xl font-extrabold", r.id === meId && "ring-4 ring-primary")}>
                  {r.name.charAt(0).toUpperCase()}
                </span>
                <p className="w-full truncate text-sm font-bold">{r.name}{r.id === meId && " (Kamu)"}</p>
                <p className="text-xs font-semibold text-muted-foreground">{r.points.toLocaleString("id-ID")} poin</p>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">Belum ada</span>
            )}
            <div className={cn("grid w-full place-items-center rounded-t-xl border-2 border-b-0 border-ink font-display text-3xl font-extrabold", h, color)} aria-label={label}>
              {place}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RankRow({ row, rank, me }: { row: PublicRankRow; rank: number; me: boolean }) {
  return (
    <li className={cn("flex items-center gap-3 px-4 py-3", me && "bg-accent")}>
      <span className="w-8 text-center font-display text-lg font-extrabold text-muted-foreground">{rank}</span>
      <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink bg-card font-bold">
        {row.name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{row.name}{me && " (Kamu)"}</p>
        <p className="text-xs text-muted-foreground">{row.levels_completed} level lulus</p>
      </div>
      <span className="font-bold">{row.points.toLocaleString("id-ID")}</span>
    </li>
  );
}
