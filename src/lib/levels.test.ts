import { DEFAULT_CAST } from "./characters";
import { describe, expect, it } from "vitest";
import { emptyVocab, publishProblems, resolveImage, toLevels, type LevelData } from "./levels";

const v = (ar: string, meaning: string) => ({ ...emptyVocab(), ar, meaning });
const line = (ar: string) => ({ speaker: "A" as const, ar, id: "x" });

describe("publishing a level", () => {
  it("accepts a level with a title, 4 mufrodat and 2 hiwar lines", () => {
    const lvl = { title: "Di Pasar", vocab: [v("أ", "a"), v("ب", "b"), v("ت", "c"), v("ث", "d")], dialog: [line("ا"), line("ب")] };
    expect(publishProblems(lvl)).toEqual([]);
  });
  it("refuses a level with only 3 complete mufrodat", () => {
    const lvl = { title: "Di Pasar", vocab: [v("أ", "a"), v("ب", "b"), v("ت", "c"), v("ث", "")], dialog: [line("ا"), line("ب")] };
    expect(publishProblems(lvl)).toHaveLength(1);
  });
  it("refuses a level with 1 hiwar line or no title", () => {
    const lvl = { title: " ", vocab: [v("أ", "a"), v("ب", "b"), v("ت", "c"), v("ث", "d")], dialog: [line("ا")] };
    expect(publishProblems(lvl)).toHaveLength(2);
  });
});

describe("level order", () => {
  it("numbers levels by their position, not their id", () => {
    const row = (id: number, position: number): LevelData => ({
      id, position, published: true, title: "", arabic: "", tagline: "", intro: "", image: "preset:kelas", vocab: [], dialog: [], characters: DEFAULT_CAST,
    });
    expect(toLevels([row(7, 2), row(3, 1)]).map((l) => [l.id, l.number])).toEqual([[3, 1], [7, 2]]);
  });
  it("serves uploaded backgrounds through the app", () => {
    expect(resolveImage("upload:abc.jpg")).toBe("/api/public/level-image?path=abc.jpg");
  });
});
