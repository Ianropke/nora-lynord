import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  useProgress,
  validateProgress,
  parseProgress,
  defaultProgress,
  CURRENT_PROGRESS_VERSION,
  REWARDS,
} from "./useProgress";
import { MAX_WORLD_ID } from "../data/words";

const STORAGE_KEY = "nora-lynord-progress";

describe("useProgress & validateProgress Hardening Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe("validateProgress Unit Tests", () => {
    it("returns defaultProgress for null or non-object inputs", () => {
      expect(validateProgress(null)).toEqual(defaultProgress);
      expect(validateProgress(undefined)).toEqual(defaultProgress);
      expect(validateProgress("corrupted string")).toEqual(defaultProgress);
      expect(validateProgress(123)).toEqual(defaultProgress);
    });

    it("handles legacy un-wrapped flat JSON storage structures", () => {
      const legacyPayload = {
        stars: 25,
        completedWorlds: [1, 2],
        unlockedWorlds: [1, 2, 3],
      };
      const validated = validateProgress(legacyPayload);
      expect(validated.stars).toBe(25);
      expect(validated.completedWorlds).toEqual([1, 2]);
      expect(validated.unlockedWorlds).toEqual([1, 2, 3]);
    });

    it("sanitizes negative stars to 0", () => {
      const raw = { stars: -50 };
      const validated = validateProgress(raw);
      expect(validated.stars).toBe(0);
    });

    it("sanitizes string or non-finite stars to 0", () => {
      expect(validateProgress({ stars: "hello" }).stars).toBe(0);
      expect(validateProgress({ stars: NaN }).stars).toBe(0);
      expect(validateProgress({ stars: Infinity }).stars).toBe(0);
    });

    it("sanitizes floating point stars to integer", () => {
      const raw = { stars: 15.8 };
      const validated = validateProgress(raw);
      expect(validated.stars).toBe(15);
    });

    it("strips invalid, negative, or out-of-bounds world IDs", () => {
      const raw = {
        unlockedWorlds: [-1, 0, 1, 5, MAX_WORLD_ID + 1, 999, "invalid"],
        completedWorlds: [-10, 2, MAX_WORLD_ID + 1, null],
      };
      const validated = validateProgress(raw);
      expect(validated.unlockedWorlds).toEqual([1, 2, 3, 5]);
      expect(validated.completedWorlds).toEqual([2]);
    });

    it("deduplicates array entries", () => {
      const raw = {
        unlockedWorlds: [1, 1, 2, 2, 3],
        completedStories: ["story-1", "story-1", "story-2"],
        hardWords: ["kat", "kat", "hund"],
      };
      const validated = validateProgress(raw);
      expect(validated.unlockedWorlds).toEqual([1, 2, 3]);
      expect(validated.completedStories).toEqual(["story-1", "story-2"]);
      expect(validated.hardWords).toEqual(["kat", "hund"]);
    });

    it("handles version wrapper payload safely", () => {
      const raw = {
        version: CURRENT_PROGRESS_VERSION,
        data: {
          stars: 40,
          completedWorlds: [1, 2],
        },
      };
      const validated = validateProgress(raw);
      expect(validated.stars).toBe(40);
      expect(validated.completedWorlds).toEqual([1, 2]);
    });
  });

  describe("parseProgress Unit Tests", () => {
    it("handles null gracefully", () => {
      expect(parseProgress(null)).toEqual(defaultProgress);
    });

    it("handles corrupted JSON gracefully", () => {
      expect(parseProgress("{ invalid json payload...")).toEqual(defaultProgress);
      expect(parseProgress("null")).toEqual(defaultProgress);
      expect(parseProgress("[]")).toEqual(defaultProgress);
      expect(parseProgress('"hello"')).toEqual(defaultProgress);
    });

    it("parses valid JSON successfully", () => {
      const payload = JSON.stringify({ version: 1, data: { stars: 30, completedWorlds: [1] } });
      const parsed = parseProgress(payload);
      expect(parsed.stars).toBe(30);
      expect(parsed.completedWorlds).toEqual([1]);
    });
  });

  describe("useProgress Hook Functionality & Idempotency", () => {
    it("initializes with default state when localStorage is empty", () => {
      const { result } = renderHook(() => useProgress());
      expect(result.current.progress.unlockedWorlds).toEqual([1]);
      expect(result.current.progress.stars).toBe(0);
      expect(result.current.progress.completedWorlds).toEqual([]);
    });

    it("is 100% idempotent when completing the same world 10 times repeatedly", () => {
      const { result } = renderHook(() => useProgress());

      act(() => {
        result.current.completeWorld(1);
      });
      const firstState = { ...result.current.progress };

      // Call 10 times repeatedly
      act(() => {
        for (let i = 0; i < 10; i++) {
          result.current.completeWorld(1);
        }
      });

      expect(result.current.progress).toEqual(firstState);
      expect(result.current.progress.completedWorlds).toEqual([1]);
      expect(result.current.progress.unlockedWorlds).toEqual([1, 2]);
      expect(result.current.progress.stars).toBe(REWARDS.WORLD_COMPLETION);
    });

    it("does not unlock World 73 when World 72 (MAX_WORLD_ID) is completed", () => {
      const { result } = renderHook(() => useProgress());

      act(() => {
        result.current.completeWorld(MAX_WORLD_ID);
      });

      expect(result.current.progress.completedWorlds).toEqual([MAX_WORLD_ID]);
      expect(result.current.progress.unlockedWorlds.every((w) => w <= MAX_WORLD_ID)).toBe(true);
      expect(result.current.progress.unlockedWorlds).not.toContain(MAX_WORLD_ID + 1);
    });

    it("is idempotent when completing stories repeatedly", () => {
      const { result } = renderHook(() => useProgress());

      act(() => {
        result.current.completeStory("story-1");
        result.current.completeStory("story-1");
        result.current.completeStory("story-1");
      });

      expect(result.current.progress.completedStories).toEqual(["story-1"]);
      expect(result.current.progress.stars).toBe(REWARDS.STORY_COMPLETION);
    });

    it("is idempotent when completing math quizzes repeatedly", () => {
      const { result } = renderHook(() => useProgress());

      act(() => {
        result.current.completeMathQuiz("math-kanto-1");
        result.current.completeMathQuiz("math-kanto-1");
      });

      expect(result.current.progress.completedMathQuizzes).toEqual(["math-kanto-1"]);
      expect(result.current.progress.stars).toBe(REWARDS.MATH_QUIZ_COMPLETION);
    });

    it("is idempotent when completing multiplication tables repeatedly", () => {
      const { result } = renderHook(() => useProgress());

      act(() => {
        result.current.completeTimesTable(5);
        result.current.completeTimesTable(5);
        result.current.completeTimesTableCount(5);
        result.current.completeTimesTableCount(5);
      });

      expect(result.current.progress.completedTimesTables).toEqual([5]);
      expect(result.current.progress.completedTimesTablesCount).toEqual([5]);
      expect(result.current.progress.stars).toBe(
        REWARDS.TIMES_TABLE_COMPLETION + REWARDS.TIMES_TABLE_COUNT_COMPLETION
      );
    });

    it("resets progress cleanly", () => {
      const { result } = renderHook(() => useProgress());

      act(() => {
        result.current.completeWorld(1);
        result.current.completeStory("story-1");
      });
      expect(result.current.progress.stars).toBeGreaterThan(0);

      act(() => {
        result.current.resetProgress();
      });

      expect(result.current.progress).toEqual(defaultProgress);
    });

    it("handles QuotaExceededError in localStorage gracefully without crashing", () => {
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });

      const { result } = renderHook(() => useProgress());

      expect(() => {
        act(() => {
          result.current.addStars(10);
        });
      }).not.toThrow();

      expect(result.current.progress.stars).toBe(10);
    });

    it("restores progress from backup and sanitizes invalid fields", () => {
      const { result } = renderHook(() => useProgress());

      act(() => {
        result.current.restoreProgress({
          ...defaultProgress,
          stars: 42,
          unlockedWorlds: [1, 2, 999],
          hardWords: ["hvad", ""],
        });
      });

      expect(result.current.progress.stars).toBe(42);
      expect(result.current.progress.unlockedWorlds).toEqual([1, 2]);
      expect(result.current.progress.hardWords).toEqual(["hvad"]);
    });

    it("accumulates active practice seconds by day and ignores invalid values", () => {
      const { result } = renderHook(() => useProgress());

      act(() => {
        result.current.addPracticeSeconds(45);
        result.current.addPracticeSeconds(30);
        result.current.addPracticeSeconds(-10);
        result.current.addPracticeSeconds(0);
      });

      expect(result.current.progress.totalPracticeSeconds).toBe(75);
      const dayTotals = Object.values(result.current.progress.practiceSecondsByDate);
      expect(dayTotals).toEqual([75]);
    });
  });
});
