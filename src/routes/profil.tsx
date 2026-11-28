import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Award, Crown, Footprints, GraduationCap, LogOut, Sparkles, Star, Target, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppHeader, BottomNav } from "@/components/arabiku/AppHeader";
import { PlayerGate } from "@/components/arabiku/PlayerGate";
import { useGame } from "@/hooks/use-game";
import { leaderboardQuery } from "@/lib/leaderboard-query";
import { earnedBadges, levelsCompleted, type BadgeId, type Player } from "@/lib/progress";
import { levelsQuery } from "@/lib/levels-query";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/profil")({
  head: () => ({
    meta: [
      { title: "Profil Saya — Arabiku AI" },
      { name: "description", content: "Rapor belajar, statistik poin, dan koleksi lencana prestasimu di Arabiku AI." },
      { property: "og:title", content: "Profil Saya — Arabiku AI" },
      { property: "og:description", content: "Lihat rapor dan lencana prestasi belajar Bahasa Arab." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => (await context.queryClient.ensureQueryData(levelsQuery)).map((l) => l.id),
  component: ProfilePage,
});

const BADGES: { id: BadgeId; label: string; desc: string; icon: typeof Award }[] = [
  { id: "first-step", label: "Langkah Pertama", desc: "Lulus Level 1", icon: Footprints },
  { id: "perfect", label: "Sempurna", desc: "Skor 100 di kuis mana pun", icon: Sparkles },
  { id: "halfway", label: "Setengah Jalan", desc: "Lulus 3 level", icon: Target },
  { id: "graduate", label: "Lulusan Arabiku", desc: "Lulus semua level", icon: GraduationCap },
  { id: "top3", label: "Juara Kelas", desc: "Masuk 3 besar papan peringkat", icon: Crown },
];

function ProfilePage() {
  const { player, logout } = useGame();
  return <PlayerGate player={player}>{(p) => <ProfileView player={p} onLogout={logout} />}</PlayerGate>;
}

function ProfileView({ player, onLogout }: { player: Player; onLogout: () => void }) {
  const navigate = useNavigate();
  const order = Route.useLoaderData();
  const { data } = useQuery(leaderboardQuery);
  const idx = data?.players.findIndex((r) => r.id === player.id) ?? -1;
  const rank = idx >= 0 ? idx + 1 : null;
  const badges = new Set(earnedBadges(player, rank, order));
  const best = Math.max(0, ...Object.values(player.levels).map((l) => l.bestScore));

  const stats = [
    { label: "Total Poin", value: player.points.toLocaleString("id-ID"), icon: Star },
    { label: "Level Lulus", value: `${levelsCompleted(player, order)}/${order.length}`, icon: GraduationCap },
    { label: "Skor Kuis Terbaik", value: best, icon: Target },
    { label: "Peringkat", value: rank ? `#${rank}` : "–", icon: Trophy },
  ];

  const signOut = () => {
    onLogout();
    navigate({ to: "/", replace: true });
  };

  return (
    <div className="min-h-screen bg-pattern">
      <AppHeader player={player} />
      <main className="mx-auto max-w-2xl space-y-6 px-4 pt-8 pb-28">
        <section className="card-ink flex items-center gap-4 p-6">
          <span className="grid size-20 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-primary font-display text-4xl font-extrabold text-primary-foreground shadow-[3px_3px_0_0_var(--ink)]">
            {player.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Pembelajar</p>
            <h1 className="truncate text-2xl font-extrabold sm:text-3xl">{player.name}</h1>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3">
          {stats.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border-2 border-ink bg-card p-4">
              <Icon className="mb-2 size-5 text-primary" />
              <p className="font-display text-2xl font-extrabold">{value}</p>
              <p className="text-xs font-semibold text-muted-foreground">{label}</p>
            </div>
          ))}
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold">Koleksi Lencana</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {BADGES.map(({ id, label, desc, icon: Icon }) => {
              const got = badges.has(id);
              return (
                <li key={id} className={cn("rounded-2xl border-2 p-4 text-center", got ? "border-ink bg-card" : "border-dashed border-border bg-muted/50 opacity-60")}>
                  <span className={cn("mx-auto mb-2 grid size-12 place-items-center rounded-full border-2", got ? "border-ink bg-primary text-primary-foreground" : "border-border text-muted-foreground")}>
                    <Icon className="size-6" />
                  </span>
                  <p className="text-sm font-bold">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <Button variant="outline" size="lg" className="w-full border-2 border-ink" onClick={signOut}>
          <LogOut /> Keluar
        </Button>
      </main>
      <BottomNav />
    </div>
  );
}
