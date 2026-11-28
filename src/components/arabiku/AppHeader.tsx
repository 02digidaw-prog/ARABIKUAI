import { useRef, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Map, Star, Trophy, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Player } from "@/lib/progress";

/** Logo. Tapping it 5 times quickly opens the owner page (unless secret is false). */
export function Logo({ secret = true }: { secret?: boolean }) {
  const navigate = useNavigate();
  const taps = useRef<number[]>([]);
  const onSecretTap = () => {
    if (!secret) return;
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 3000), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      navigate({ to: "/pemilik" });
    }
  };
  return (
    <button
      type="button"
      onClick={onSecretTap}
      className="flex items-center gap-2.5 select-none"
      aria-label="Arabiku AI"
    >
      <span className="grid size-10 place-items-center rounded-xl border-2 border-ink bg-primary font-arabic text-xl leading-none text-primary-foreground shadow-[3px_3px_0_0_var(--ink)]">
        ع
      </span>
      <span className="font-display text-xl font-extrabold tracking-tight">
        Arabiku<span className="text-primary"> AI</span>
      </span>
    </button>
  );
}

export function AppHeader({
  player,
  onLogout,
  left,
}: {
  player: Player;
  onLogout?: () => void;
  left?: ReactNode;
}) {
  const tabs = left ? null : <TabLinks variant="top" />;
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-3">
          {left}
          <Logo />
        </div>
        {tabs && <nav className="hidden md:block" aria-label="Menu utama">{tabs}</nav>}
        <div className="flex items-center gap-2">
          <div className="hidden text-right sm:block">
            <p className="text-xs text-muted-foreground">Ahlan,</p>
            <p className="max-w-[10rem] truncate text-sm font-semibold">{player.name}</p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border-2 border-ink bg-ink px-3 py-1.5 text-sm font-bold text-ink-foreground">
            <Star className="size-4 fill-primary-glow text-primary-glow" />
            <span>{player.points.toLocaleString("id-ID")}</span>
          </div>
          {onLogout && (
            <Button variant="ghost" size="icon" onClick={onLogout} aria-label="Keluar">
              <LogOut />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

const TABS = [
  { to: "/peta", label: "Peta", icon: Map },
  { to: "/peringkat", label: "Peringkat", icon: Trophy },
  { to: "/profil", label: "Profil", icon: User },
] as const;

function TabLinks({ variant }: { variant: "top" | "bottom" }) {
  return (
    <ul className={cn("flex", variant === "top" ? "gap-1" : "justify-around")}>
      {TABS.map(({ to, label, icon: Icon }) => (
        <li key={to} className={variant === "bottom" ? "flex-1" : undefined}>
          <Link
            to={to}
            className={cn(
              "flex items-center justify-center rounded-xl font-bold transition-colors",
              variant === "top"
                ? "gap-2 px-4 py-2 text-sm hover:bg-muted"
                : "flex-col gap-0.5 py-2 text-[11px] text-muted-foreground",
            )}
            activeProps={{
              className:
                variant === "top"
                  ? "bg-primary text-primary-foreground hover:bg-primary"
                  : "text-primary",
            }}
          >
            <Icon className={variant === "top" ? "size-4" : "size-6"} />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Mobile tab bar: Peta, Peringkat, Profil. Pages using it need bottom padding (pb-24). */
export function BottomNav() {
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <TabLinks variant="bottom" />
    </nav>
  );
}
