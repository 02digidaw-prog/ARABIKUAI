// Pure game rules for Arabiku AI: passing score, points and level unlocking.

/** Upper bound on how many levels the owner can create (used to validate synced progress). */
export const MAX_LEVELS = 50;
/** Minimum quiz score (percent) needed to pass a level and unlock the next one. */
export const PASS_SCORE = 80;

export const POINTS = {
  /** Finishing the vocabulary (mufrodat) stage of a level, once per level. */
  vocab: 50,
  /** Flipping every flashcard of a level, once per level. */
  flashcards: 20,
  /** Each correct quiz answer beyond the player's previous best for that level. */
  perCorrect: 10,
  /** First time a level's quiz is passed. */
  passBonus: 50,
} as const;

/** Wrong replies allowed in the interactive story before it must be replayed. */
export const MAX_STORY_MISTAKES = 1;

/** The story counts as understood (points + SAMAIN unlock) only with few enough wrong replies. */
export function storyCleared(mistakes: number): boolean {
  return mistakes <= MAX_STORY_MISTAKES;
}

export const QUESTIONS_PER_QUIZ = 10;
export const MAX_POINTS =
  MAX_LEVELS *
  (POINTS.vocab + POINTS.flashcards + POINTS.perCorrect * QUESTIONS_PER_QUIZ + POINTS.passBonus);

export type LevelProgress = {
  vocabDone: boolean;
  flashDone: boolean;
  bestScore: number; // percent
  bestCorrect: number;
  passed: boolean;
};

export type Player = {
  id: string;
  name: string;
  points: number;
  levels: Record<string, LevelProgress>;
};

export function emptyLevel(): LevelProgress {
  return { vocabDone: false, flashDone: false, bestScore: 0, bestCorrect: 0, passed: false };
}

export function getLevelProgress(player: Player, level: number): LevelProgress {
  return player.levels[String(level)] ?? emptyLevel();
}

export function scorePercent(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

export function isPassingScore(score: number): boolean {
  return score >= PASS_SCORE;
}

/** Number of quiz questions for a level with this many mufrodat. */
export function quizSize(vocabCount: number): number {
  return Math.min(QUESTIONS_PER_QUIZ, vocabCount);
}

/**
 * A level is open when it is first on the map or the level before it (in map `order`, a list of
 * level ids) has been passed.
 */
export function isLevelUnlocked(player: Player, levelId: number, order: number[]): boolean {
  const i = order.indexOf(levelId);
  if (i < 0) return false;
  if (i === 0) return true;
  return getLevelProgress(player, order[i - 1]!).passed;
}

/** Passed levels, counting only levels still on the map when `order` is given. */
export function levelsCompleted(player: Player, order?: number[]): number {
  if (order) return order.filter((id) => getLevelProgress(player, id).passed).length;
  return Object.values(player.levels).filter((l) => l.passed).length;
}

/** The first level on the map that is not passed yet (the last one when all are passed). */
export function currentLevelId(player: Player, order: number[]): number | undefined {
  return order.find((id) => !getLevelProgress(player, id).passed) ?? order[order.length - 1];
}

/** The level after `levelId` on the map, if any. */
export function nextLevelId(order: number[], levelId: number): number | undefined {
  const i = order.indexOf(levelId);
  return i >= 0 ? order[i + 1] : undefined;
}

function withLevel(player: Player, level: number, next: LevelProgress, earned: number): Player {
  return {
    ...player,
    points: player.points + earned,
    levels: { ...player.levels, [String(level)]: next },
  };
}

export function applyVocabDone(player: Player, level: number): { player: Player; earned: number } {
  const prev = getLevelProgress(player, level);
  if (prev.vocabDone) return { player, earned: 0 };
  const earned = POINTS.vocab;
  return { player: withLevel(player, level, { ...prev, vocabDone: true }, earned), earned };
}

export function applyFlashcardsDone(
  player: Player,
  level: number,
): { player: Player; earned: number } {
  const prev = getLevelProgress(player, level);
  if (prev.flashDone) return { player, earned: 0 };
  const earned = POINTS.flashcards;
  return { player: withLevel(player, level, { ...prev, flashDone: true }, earned), earned };
}

export function applyQuizResult(
  player: Player,
  level: number,
  correct: number,
  total: number,
): { player: Player; earned: number; score: number; passed: boolean; firstPass: boolean } {
  const prev = getLevelProgress(player, level);
  const score = scorePercent(correct, total);
  const passed = isPassingScore(score);
  const firstPass = passed && !prev.passed;
  const improvement = Math.max(0, correct - prev.bestCorrect);
  const earned = improvement * POINTS.perCorrect + (firstPass ? POINTS.passBonus : 0);
  const next: LevelProgress = {
    ...prev,
    bestScore: Math.max(prev.bestScore, score),
    bestCorrect: Math.max(prev.bestCorrect, correct),
    passed: prev.passed || passed,
  };
  return { player: withLevel(player, level, next, earned), earned, score, passed, firstPass };
}

export type BadgeId = "first-step" | "perfect" | "halfway" | "graduate" | "top3";

/** Badges a learner has earned. `rank` is their 1-based leaderboard position, `order` the map's level ids. */
export function earnedBadges(player: Player, rank: number | null, order: number[]): BadgeId[] {
  const done = levelsCompleted(player, order);
  const out: BadgeId[] = [];
  if (order.length > 0 && getLevelProgress(player, order[0]!).passed) out.push("first-step");
  if (Object.values(player.levels).some((l) => l.bestScore === 100)) out.push("perfect");
  if (done >= 3) out.push("halfway");
  if (order.length > 0 && done >= order.length) out.push("graduate");
  if (rank !== null && rank >= 1 && rank <= 3 && player.points > 0) out.push("top3");
  return out;
}

/** Points needed to pass the learner directly above (0 if already first). */
export function pointsToNextRank(myPoints: number, abovePoints: number | null): number {
  if (abovePoints === null) return 0;
  return Math.max(0, abovePoints - myPoints + 1);
}
