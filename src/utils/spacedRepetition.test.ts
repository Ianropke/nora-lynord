import { describe, it, expect } from "vitest";
import {
  computeNextMastery,
  computeUpdatedStreak,
  getCompanionEvolution,
  selectDailyMissionWords,
  getOverallMasteryStats,
} from "./spacedRepetition";

describe("Spaced Repetition & Adaptive Mastery Engine", () => {
  it("advances Leitner box on correct recall and schedules future review", () => {
    const now = 1_700_000_000_000;
    const rec1 = computeNextMastery(undefined, true, now);
    expect(rec1.box).toBe(1);
    expect(rec1.correct).toBe(1);
    expect(rec1.streak).toBe(1);
    expect(rec1.nextReviewAt).toBeGreaterThan(now);

    const rec2 = computeNextMastery(rec1, true, now + 1000);
    expect(rec2.box).toBe(2);
    expect(rec2.streak).toBe(2);
    expect(rec2.nextReviewAt - (now + 1000)).toBeGreaterThan(rec1.nextReviewAt - now);
  });

  it("drops box gently and resets streak on incorrect recall", () => {
    const now = 1_700_000_000_000;
    const mastered = {
      box: 4,
      correct: 6,
      wrong: 0,
      streak: 5,
      lastSeenAt: now - 1000,
      nextReviewAt: now + 10000,
    };
    const afterMiss = computeNextMastery(mastered, false, now);
    expect(afterMiss.box).toBe(1);
    expect(afterMiss.streak).toBe(0);
    expect(afterMiss.wrong).toBe(1);
    expect(afterMiss.nextReviewAt).toBe(now);
  });

  it("tracks consecutive daily streaks accurately", () => {
    expect(computeUpdatedStreak(0, null, "2026-11-26")).toEqual({
      dailyStreak: 1,
      lastPracticeDate: "2026-11-26",
    });
    expect(computeUpdatedStreak(3, "2026-11-26", "2026-11-26")).toEqual({
      dailyStreak: 3,
      lastPracticeDate: "2026-11-26",
    });
    expect(computeUpdatedStreak(3, "2026-11-25", "2026-11-26")).toEqual({
      dailyStreak: 4,
      lastPracticeDate: "2026-11-26",
    });
    expect(computeUpdatedStreak(5, "2026-11-20", "2026-11-26")).toEqual({
      dailyStreak: 1,
      lastPracticeDate: "2026-11-26",
    });
  });

  it("evolves companions smoothly across star milestones", () => {
    expect(getCompanionEvolution("pikachu", 0).current.stage).toBe(1);
    expect(getCompanionEvolution("pikachu", 45).current.stage).toBe(2);
    expect(getCompanionEvolution("pikachu", 150).current.stage).toBe(3);
    expect(getCompanionEvolution("pikachu", 300).current.stage).toBe(4);
    expect(getCompanionEvolution("pikachu", 300).next).toBeNull();
  });

  it("prioritizes hard words and due review words in Daily Mission selection", () => {
    const now = 1_700_000_000_000;
    const mastery = {
      er: { box: 1, correct: 1, wrong: 0, streak: 1, lastSeenAt: now - 50000, nextReviewAt: now - 1000 },
    };
    const mission = selectDailyMissionWords([1], ["ikke"], mastery, 5, now);
    expect(mission.words).toHaveLength(5);
    expect(mission.words[0]?.text).toBe("ikke");
    expect(mission.words.some((w) => w.text === "er")).toBe(true);
    expect(mission.hardCount).toBe(1);
    expect(mission.dueCount).toBe(1);
  });

  it("reports null accuracy when zero attempts exist (Anti-Mocking invariant)", () => {
    const empty = getOverallMasteryStats({});
    expect(empty.accuracyPercent).toBeNull();
    expect(empty.practicedWords).toBe(0);
  });
});
