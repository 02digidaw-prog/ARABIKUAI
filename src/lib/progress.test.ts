import { describe, expect, it } from "vitest";
import {
  applyFlashcardsDone,
  applyQuizResult,
  applyVocabDone,
  isLevelUnlocked,
  isPassingScore,
  type Player,
} from "./progress";

const fresh = (): Player => ({ id: "p1", name: "Aisyah", points: 0, levels: {} });

describe("level pass threshold", () => {
  it("passes a level at a score of 80", () => {
    expect(isPassingScore(80)).toBe(true);
  });

  it("does not pass a level at a score of 79", () => {
    expect(isPassingScore(79)).toBe(false);
  });
});

describe("level unlocking", () => {
  it("keeps level 2 locked until level 1's quiz scores at least 80", () => {
    const failed = applyQuizResult(fresh(), 1, 7, 10).player; // 70%
    expect(isLevelUnlocked(failed, 2, [1, 2, 3])).toBe(false);
    const passed = applyQuizResult(failed, 1, 8, 10).player; // 80%
    expect(isLevelUnlocked(passed, 2, [1, 2, 3])).toBe(true);
  });

  it("always has the first level on the map open", () => {
    expect(isLevelUnlocked(fresh(), 1, [1, 2])).toBe(true);
    expect(isLevelUnlocked(fresh(), 9, [9, 1])).toBe(true);
  });

  it("follows the owner's map order, not the level ids", () => {
    // Owner moved new level 6 between level 1 and level 2.
    const passed1 = applyQuizResult(fresh(), 1, 8, 10).player;
    expect(isLevelUnlocked(passed1, 6, [1, 6, 2])).toBe(true);
    expect(isLevelUnlocked(passed1, 2, [1, 6, 2])).toBe(false);
  });

  it("keeps levels that are not on the map closed", () => {
    expect(isLevelUnlocked(fresh(), 4, [1, 2])).toBe(false);
  });
});

describe("points", () => {
  it("awards 50 points for finishing a level's vocabulary only once", () => {
    const once = applyVocabDone(fresh(), 1);
    expect(once.earned).toBe(50);
    expect(applyVocabDone(once.player, 1).earned).toBe(0);
  });

  it("awards 20 points for finishing a level's flashcards only once", () => {
    const once = applyFlashcardsDone(fresh(), 1);
    expect(once.earned).toBe(20);
    expect(applyFlashcardsDone(once.player, 1).earned).toBe(0);
  });

  it("awards 10 per correct answer plus a 50 bonus on the first pass", () => {
    expect(applyQuizResult(fresh(), 1, 9, 10).earned).toBe(140);
  });

  it("does not re-award points when the quiz is repeated with the same score", () => {
    const first = applyQuizResult(fresh(), 1, 9, 10).player;
    expect(applyQuizResult(first, 1, 9, 10).earned).toBe(0);
  });

  it("only awards the improvement when a repeated quiz scores higher", () => {
    const first = applyQuizResult(fresh(), 1, 6, 10).player; // 60, not passed
    expect(applyQuizResult(first, 1, 8, 10).earned).toBe(20 + 50);
  });
});

import { earnedBadges as _eb, pointsToNextRank as _pn } from "./progress";
describe("lencana & peringkat", () => {
  const base = { id: "x", name: "A", points: 100, levels: {} };
  const lv = (score: number) => ({ vocabDone: true, flashDone: true, bestScore: score, bestCorrect: score / 10, passed: score >= 80 });
  it("lulus level 1 memberi lencana Langkah Pertama", () => {
    expect(_eb({ ...base, levels: { "1": lv(80) } }, null, [1, 2])).toContain("first-step");
  });
  it("skor 100 memberi lencana Sempurna", () => {
    expect(_eb({ ...base, levels: { "1": lv(100) } }, null, [1, 2])).toContain("perfect");
  });
  it("peringkat 3 dapat lencana Juara, peringkat 4 tidak", () => {
    expect(_eb(base, 3, [1])).toContain("top3");
    expect(_eb(base, 4, [1])).not.toContain("top3");
  });
  it("butuh selisih + 1 poin untuk menyalip", () => {
    expect(_pn(180, 200)).toBe(21);
    expect(_pn(200, null)).toBe(0);
  });
});

describe("level count from the owner's map", () => {
  it("gives the graduate badge only when every level on the map is passed", () => {
    const lv = { vocabDone: true, flashDone: true, bestScore: 90, bestCorrect: 9, passed: true };
    const p = { id: "x", name: "A", points: 10, levels: { "1": lv, "2": lv } };
    expect(_eb(p, null, [1, 2])).toContain("graduate");
    expect(_eb(p, null, [1, 2, 6])).not.toContain("graduate");
  });
});

import { storyCleared as _storyCleared } from "./progress";
import { describe as _d, it as _it, expect as _e } from "vitest";
_d("story challenge", () => {
  _it("clears with no mistakes or one mistake", () => {
    _e(_storyCleared(0)).toBe(true);
    _e(_storyCleared(1)).toBe(true);
  });
  _it("must be replayed after two mistakes", () => {
    _e(_storyCleared(2)).toBe(false);
  });
});
