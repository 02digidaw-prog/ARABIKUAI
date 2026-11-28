import { useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import type { Player } from "@/lib/progress";

/** Renders children only when a learner name is saved on this device; otherwise sends them to sign in. */
export function PlayerGate({
  player,
  children,
}: {
  player: Player | null | undefined;
  children: (player: Player) => ReactNode;
}) {
  const navigate = useNavigate();
  useEffect(() => {
    if (player === null) navigate({ to: "/", replace: true });
  }, [player, navigate]);

  if (!player) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }
  return <>{children(player)}</>;
}
