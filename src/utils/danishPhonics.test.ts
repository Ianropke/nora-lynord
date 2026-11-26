import { describe, it, expect } from "vitest";
import {
  splitIntoSyllables,
  getPhonicsTip,
  selectSmartDistractors,
  getSpellingDistractorLetters,
} from "./danishPhonics";

describe("Danish Phonics & Orthographic Mapping Engine", () => {
  it("splits multi-syllable Danish words accurately", () => {
    expect(splitIntoSyllables("sommerfugl")).toEqual(["som", "mer", "fugl"]);
    expect(splitIntoSyllables("hjerte")).toEqual(["hjer", "te"]);
    expect(splitIntoSyllables("skildpadde")).toEqual(["skild", "pad", "de"]);
    expect(splitIntoSyllables("jeg")).toEqual(["jeg"]);
  });

  it("preserves capitalization on capitalized words", () => {
    expect(splitIntoSyllables("Sommerfugl")).toEqual(["Som", "mer", "fugl"]);
  });

  it("identifies Danish orthographic tips accurately", () => {
    expect(getPhonicsTip("hvad")?.label).toContain("hv-");
    expect(getPhonicsTip("hjerte")?.label).toContain("hj-");
    expect(getPhonicsTip("synge")?.label).toContain("NG");
    expect(getPhonicsTip("ikke")?.label).toContain("Dobbelt");
    expect(getPhonicsTip("træ")?.label).toContain("Æ");
  });

  it("selects distinct orthographically challenging distractors excluding the target", () => {
    const pool = ["hund", "hus", "hjem", "hat", "sommerfugl", "krokodille", "kat"];
    const distractors = selectSmartDistractors("hund", pool, 3, "challenge", () => 0.1);
    expect(distractors).toHaveLength(3);
    expect(distractors).not.toContain("hund");
    // Should prefer short h-words like hus/hat/hjem over krokodille
    expect(distractors).toContain("hus");
  });

  it("generates distractor spelling letters not already in the target word", () => {
    const extras = getSpellingDistractorLetters("stjerne", 2, () => 0.25);
    expect(extras).toHaveLength(2);
    for (const ch of extras) {
      expect("stjerne").not.toContain(ch);
    }
  });
});
