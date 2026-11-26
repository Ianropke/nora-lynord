import { describe, it, expect } from "vitest";
import { regions, worlds, MAX_WORLD_ID } from "../data/words";
import { mathQuizzes, mathRegions } from "../data/math";
import { stories } from "../data/stories";

describe("Data Model Invariants & Integrity Tests", () => {
  it("has exactly 6 regions and 72 worlds", () => {
    expect(regions).toHaveLength(6);
    expect(worlds).toHaveLength(72);
    expect(MAX_WORLD_ID).toBe(72);
  });

  it("has exactly 10 words per world (720 total words)", () => {
    let totalWordCount = 0;
    worlds.forEach((world) => {
      expect(world.words).toHaveLength(10);
      totalWordCount += world.words.length;
    });
    expect(totalWordCount).toBe(720);
  });

  it("guarantees 100% unique word texts across all 720 words", () => {
    const allWords = worlds.flatMap((w) => w.words.map((word) => word.text.toLowerCase().trim()));
    const uniqueSet = new Set(allWords);
    expect(uniqueSet.size).toBe(720);
  });

  it("guarantees unique IDs for all words and worlds", () => {
    const worldIds = new Set(worlds.map((w) => w.id));
    expect(worldIds.size).toBe(72);

    const wordIds = new Set(worlds.flatMap((w) => w.words.map((word) => word.id)));
    expect(wordIds.size).toBe(720);
  });

  it("has 8 math regions and 24 math quizzes", () => {
    expect(mathRegions).toHaveLength(8);
    expect(mathQuizzes).toHaveLength(24);
  });

  it("has valid interactive stories", () => {
    expect(stories.length).toBeGreaterThan(0);
    stories.forEach((story) => {
      expect(story.id).toBeTruthy();
      expect(story.title).toBeTruthy();
      expect(story.text).toBeTruthy();
    });
  });
});
