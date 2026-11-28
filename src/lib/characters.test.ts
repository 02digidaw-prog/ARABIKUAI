import { describe, expect, it } from "vitest";
import { DEFAULT_CAST, PRESET_CHARACTERS, normalizeCast } from "./characters";
import { DEFAULT_VOICE, VOICES, getVoice, isVoiceKey } from "./voices";

describe("character voices", () => {
  it("offers 10 distinct voices covering children, young, adult and elderly", () => {
    expect(VOICES).toHaveLength(10);
    expect(new Set(VOICES.map((v) => v.key)).size).toBe(10);
    expect(new Set(VOICES.map((v) => v.group))).toEqual(new Set(["Anak-anak", "Muda", "Dewasa", "Lansia"]));
  });
  it("gives two young men and two young women different voices", () => {
    const young = VOICES.filter((v) => v.group === "Muda").map((v) => v.voiceName);
    expect(new Set(young).size).toBe(4);
  });
  it("falls back to the standard voice for an unknown key", () => {
    expect(getVoice("robot").key).toBe(DEFAULT_VOICE);
  });
  it("gives every preset character a valid voice", () => {
    for (const p of PRESET_CHARACTERS) expect(isVoiceKey(p.voice)).toBe(true);
  });
});

describe("level characters", () => {
  it("defaults to Ahmad (young male) and Fatimah (young female)", () => {
    expect(normalizeCast(null)).toEqual(DEFAULT_CAST);
    expect(DEFAULT_CAST.A.voice).not.toBe(DEFAULT_CAST.B.voice);
  });
  it("keeps the owner's choices and fills only what is missing", () => {
    const cast = normalizeCast({ A: { name: "Zaid", avatar: "preset:zaid", voice: "pria-muda-tegas" }, B: { voice: "nope" } });
    expect(cast.A).toEqual({ name: "Zaid", avatar: "preset:zaid", voice: "pria-muda-tegas" });
    expect(cast.B).toEqual(DEFAULT_CAST.B);
  });
});
