import { useSyncExternalStore } from "react";
import type { Player } from "./progress";

const KEY = "arabiku:session:v2";
type Session = { token: string; player: Player };
let cache: Session | null | undefined;
const listeners = new Set<() => void>();

function read(): Session | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s?.token || !s.player || typeof s.player.name !== "string") return null;
    return { token: s.token, player: { ...s.player, levels: s.player.levels ?? {}, points: s.player.points ?? 0 } };
  } catch {
    return null;
  }
}
function getSession(): Session | null {
  if (cache === undefined) cache = read();
  return cache;
}
let lastPlayer: Player | null | undefined;
function getSnapshot(): Player | null {
  const p = getSession()?.player ?? null;
  lastPlayer = p;
  return lastPlayer;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = read();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
function write(s: Session | null) {
  cache = s;
  if (s) window.localStorage.setItem(KEY, JSON.stringify(s));
  else window.localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export function startSession(token: string, player: Player) {
  write({ token, player });
}
export function savePlayer(player: Player) {
  const s = getSession();
  if (s) write({ ...s, player });
}
export function clearSession() {
  write(null);
}
export function getToken(): string | null {
  return getSession()?.token ?? null;
}

/** undefined = not yet read (server / hydrating), null = signed out. */
export function usePlayer(): Player | null | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, () => undefined);
}
