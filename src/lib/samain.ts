// SAMAIN (semantic mnemonic): the learner's chosen sound-alike word per mufrodat (options live in level content).
import { useSyncExternalStore } from "react";

/* ---- learner choices: localStorage per player ---- */
const KEY = (player: string) => `arabiku:samain:${player}`;
type Choices = Record<string, string>; // vocab.ar -> chosen word/phrase
const listeners = new Set<() => void>();
const cache = new Map<string, Choices>();

function read(player: string): Choices {
  if (!cache.has(player)) {
    try {
      cache.set(player, JSON.parse(window.localStorage.getItem(KEY(player)) ?? "{}") as Choices);
    } catch {
      cache.set(player, {});
    }
  }
  return cache.get(player)!;
}
export function setSamain(player: string, ar: string, value: string) {
  const next = { ...read(player), [ar]: value.trim().slice(0, 80) };
  if (!value.trim()) delete next[ar];
  cache.set(player, next);
  window.localStorage.setItem(KEY(player), JSON.stringify(next));
  listeners.forEach((l) => l());
}
const EMPTY: Choices = {};
export function useSamain(player: string): Choices {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => read(player),
    () => EMPTY,
  );
}
