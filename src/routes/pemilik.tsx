import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, BookOpen, Crown, Loader2, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { LevelManager } from "@/components/arabiku/owner/LevelManager";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/arabiku/AppHeader";
import { PasswordInput } from "@/components/arabiku/PasswordInput";
import { getLeaderboard, type LeaderboardRow } from "@/lib/players.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pemilik")({
  head: () => ({
    meta: [
      { title: "Ruang Pengelola — Arabiku AI" },
      { name: "description", content: "Kelola materi level dan pantau kemajuan pembelajar Arabiku AI." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Ruang Pengelola — Arabiku AI" },
      { property: "og:description", content: "Kelola materi level dan pantau kemajuan pembelajar Arabiku AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerPage,
});

function OwnerPage() {
  const fetchBoard = useServerFn(getLeaderboard);
  const [password, setPassword] = useState("");
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"pelajar" | "level">("level");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBoard({ data: { password } });
      if (res.ok) setRows(res.players);
      else {
        setRows(null);
        setError(res.error);
      }
    } catch {
      setError("Gagal menghubungi server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-pattern">
      <header className="border-b-2 border-ink bg-ink text-ink-foreground">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div className="[&_span]:text-ink-foreground">
            <Logo secret={false} />
          </div>
          <Button asChild variant="ghost" size="sm" className="text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground">
            <Link to="/">
              <ArrowLeft /> Keluar
            </Link>
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
        {!rows ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (password) void load();
            }}
            className="card-ink mx-auto max-w-sm space-y-4 p-6"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-6 text-primary" />
              <h1 className="text-2xl font-extrabold">Ruang Pengelola</h1>
            </div>
            <p className="text-sm text-muted-foreground">Kelola materi level pembelajaran dan pantau kemajuan para pembelajar.</p>
            <div className="space-y-2">
              <Label htmlFor="pw">Kata sandi</Label>
              <PasswordInput
                id="pw"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 rounded-xl border-2 border-ink"
              />
              {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            </div>
            <Button type="submit" variant="hero" size="xl" className="w-full" disabled={loading || !password}>
              {loading && <Loader2 className="animate-spin" />} Buka Ruang Pengelola
            </Button>
          </form>
        ) : (
          <>
          <div role="tablist" aria-label="Menu pemilik" className="flex gap-2">
            {([
              { key: "level", label: "Kelola Level", icon: BookOpen },
              { key: "pelajar", label: "Pantau Pembelajar", icon: Users },
            ] as const).map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={cn(
                  "flex items-center gap-2 rounded-full border-2 border-ink px-4 py-2 text-sm font-bold",
                  tab === key ? "bg-ink text-ink-foreground shadow-[3px_3px_0_0_var(--primary)]" : "bg-card",
                )}
              >
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
          {tab === "level" ? (
            <LevelManager password={password} />
          ) : (
          <section className="space-y-5 animate-in fade-in slide-in-from-bottom-3 duration-500">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-bold uppercase tracking-wider text-primary">Khusus Pemilik</p>
                <h1 className="text-4xl font-extrabold">Papan Peringkat</h1>
                <p className="text-muted-foreground">{rows.length} pelajar terdaftar</p>
              </div>
              <Button variant="sticker" onClick={() => void load()} disabled={loading}>
                <RefreshCw className={cn(loading && "animate-spin")} /> Muat ulang
              </Button>
            </div>

            {rows.length === 0 ? (
              <div className="card-ink p-10 text-center text-muted-foreground">Belum ada pelajar.</div>
            ) : (
              <div className="card-ink overflow-hidden p-0">
                <table className="w-full text-sm">
                  <thead className="bg-ink text-left text-ink-foreground">
                    <tr>
                      <th className="px-4 py-3 font-semibold">#</th>
                      <th className="px-4 py-3 font-semibold">Nama</th>
                      <th className="px-4 py-3 text-right font-semibold">Poin</th>
                      <th className="hidden px-4 py-3 text-right font-semibold sm:table-cell">Level lulus</th>
                      <th className="hidden px-4 py-3 text-right font-semibold md:table-cell">Terakhir aktif</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.id} className={cn("border-t border-border", i < 3 && "bg-secondary/60")}>
                        <td className="px-4 py-3 font-display text-lg font-extrabold">
                          {i === 0 ? <Crown className="size-5 text-primary" /> : i + 1}
                        </td>
                        <td className="px-4 py-3 font-semibold">{r.name}</td>
                        <td className="px-4 py-3 text-right font-bold text-primary">{r.points.toLocaleString("id-ID")}</td>
                        <td className="hidden px-4 py-3 text-right sm:table-cell">
                          {r.levels_completed}
                        </td>
                        <td className="hidden px-4 py-3 text-right text-muted-foreground md:table-cell">
                          {new Date(r.updated_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          )}
          </>
        )}
      </div>
    </main>
  );
}
