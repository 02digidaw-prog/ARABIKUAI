import { useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { clearSession, getToken, savePlayer, usePlayer } from "@/lib/player-store";
import type { Player } from "@/lib/progress";
import { logoutPlayer, syncPlayer } from "@/lib/players.functions";

export function useGame() {
  const player = usePlayer();
  const sync = useServerFn(syncPlayer);
  const signOut = useServerFn(logoutPlayer);

  const commit = useCallback(
    (next: Player) => {
      savePlayer(next);
      const token = getToken();
      if (!token) return;
      sync({ data: { token, points: next.points, levels: next.levels } })
        .then((r) => {
          if (r.expired) {
            toast.error("Sesi berakhir. Silakan masuk lagi.");
            clearSession();
          }
        })
        .catch((e: unknown) => console.warn("Sinkronisasi poin gagal", e));
    },
    [sync],
  );

  const logout = useCallback(() => {
    const token = getToken();
    clearSession();
    if (token) signOut({ data: { token } }).catch(() => {});
  }, [signOut]);

  return { player, commit, logout };
}
