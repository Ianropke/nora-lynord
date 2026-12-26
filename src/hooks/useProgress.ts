import { useState, useCallback, useEffect } from "react";
import { MAX_WORLD_ID } from "../data/words";
import {
  computeNextMastery,
  computeUpdatedStreak,
  getLocalDateKey,
  type CompanionId,
  type WordMasteryMap,
  type WordMasteryRecord,
} from "../utils/spacedRepetition";

export const CURRENT_PROGRESS_VERSION = 2;

export const REWARDS = {
  WORLD_COMPLETION: 10,
  STORY_COMPLETION: 10,
  MATH_QUIZ_COMPLETION: 10,
  TIMES_TABLE_COMPLETION: 10,
  TIMES_TABLE_COUNT_COMPLETION: 10,
  DAILY_MISSION_COMPLETION: 15,
  BOSS_DEFEAT_COMPLETION: 12,
} as const;

export interface Progress {
  unlockedWorlds: number[];
  stars: number;
  hardWords: string[];
  completedWorlds: number[];
  completedStories: string[];
  completedMathQuizzes: string[];
  completedTimesTables: number[];
  completedTimesTablesCount: number[];
  /** Spaced-repetition Leitner mastery map keyed by lowercase Danish word */
  wordMastery: WordMasteryMap;
  /** Consecutive days with learning activity */
  dailyStreak: number;
  /** Local YYYY-MM-DD date of last practice */
  lastPracticeDate: string | null;
  /** Local YYYY-MM-DD date when Daily Mission was last completed */
  dailyCompletedDate: string | null;
  /** Nora's chosen evolving Pokémon companion */
  companionId: CompanionId;
  /** World IDs where Nora has defeated the Boss Arena */
  bossDefeatedWorlds: number[];
  /** Total active practice time in seconds */
  totalPracticeSeconds: number;
  /** Active practice seconds keyed by local YYYY-MM-DD date */
  practiceSecondsByDate: Record<string, number>;
}

export interface PersistedProgress {
  version: number;
  data: Progress;
}

const STORAGE_KEY = "nora-lynord-progress";
const VALID_COMPANIONS: ReadonlySet<CompanionId> = new Set([
  "pikachu",
  "eevee",
  "bulbasaur",
  "piplup",
]);
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const defaultProgress: Progress = {
  unlockedWorlds: [1],
  stars: 0,
  hardWords: [],
  completedWorlds: [],
  completedStories: [],
  completedMathQuizzes: [],
  completedTimesTables: [],
  completedTimesTablesCount: [],
  wordMastery: {},
  dailyStreak: 0,
  lastPracticeDate: null,
  dailyCompletedDate: null,
  companionId: "pikachu",
  bossDefeatedWorlds: [],
  totalPracticeSeconds: 0,
  practiceSecondsByDate: {},
};

function sanitizeWordMastery(raw: unknown): WordMasteryMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: WordMasteryMap = {};
  const obj = raw as Record<string, unknown>;

  for (const [key, val] of Object.entries(obj)) {
    const cleanKey = key.trim().toLowerCase();
    if (!cleanKey || !val || typeof val !== "object" || Array.isArray(val)) continue;
    const rec = val as Record<string, unknown>;

    const box =
      typeof rec["box"] === "number" && Number.isFinite(rec["box"])
        ? Math.max(0, Math.min(5, Math.floor(rec["box"])))
        : 0;
    const correct =
      typeof rec["correct"] === "number" && Number.isFinite(rec["correct"])
        ? Math.max(0, Math.floor(rec["correct"]))
        : 0;
    const wrong =
      typeof rec["wrong"] === "number" && Number.isFinite(rec["wrong"])
        ? Math.max(0, Math.floor(rec["wrong"]))
        : 0;
    const streak =
      typeof rec["streak"] === "number" && Number.isFinite(rec["streak"])
        ? Math.max(0, Math.floor(rec["streak"]))
        : 0;
    const lastSeenAt =
      typeof rec["lastSeenAt"] === "number" && Number.isFinite(rec["lastSeenAt"])
        ? Math.max(0, Math.floor(rec["lastSeenAt"]))
        : 0;
    const nextReviewAt =
      typeof rec["nextReviewAt"] === "number" && Number.isFinite(rec["nextReviewAt"])
        ? Math.max(0, Math.floor(rec["nextReviewAt"]))
        : 0;

    const cleanRec: WordMasteryRecord = {
      box,
      correct,
      wrong,
      streak,
      lastSeenAt,
      nextReviewAt,
    };
    result[cleanKey] = cleanRec;
  }

  return result;
}

/**
 * Validates any raw value (parsed JSON or unknown object) and guarantees a safe Progress instance.
 * Seamlessly migrates legacy v1 payloads while preserving all earned stars & badges.
 */
export function validateProgress(value: unknown): Progress {
  if (!value || typeof value !== "object") {
    return { ...defaultProgress };
  }

  const obj = value as Record<string, unknown>;

  // Support both wrapped { version, data } and raw flat objects
  const candidateData =
    obj["data"] && typeof obj["data"] === "object"
      ? (obj["data"] as Record<string, unknown>)
      : obj;

  const sanitizeNumberArray = (arr: unknown, min = 1, max = MAX_WORLD_ID): number[] => {
    if (!Array.isArray(arr)) return [];
    const valid = arr.filter(
      (x): x is number => typeof x === "number" && Number.isInteger(x) && x >= min && x <= max
    );
    return Array.from(new Set(valid)).sort((a, b) => a - b);
  };

  const sanitizeStringArray = (arr: unknown): string[] => {
    if (!Array.isArray(arr)) return [];
    const valid = arr.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
    return Array.from(new Set(valid));
  };

  const sanitizeDateKey = (val: unknown): string | null => {
    if (typeof val === "string" && DATE_KEY_REGEX.test(val)) return val;
    return null;
  };

  let stars = 0;
  if (typeof candidateData["stars"] === "number" && Number.isFinite(candidateData["stars"])) {
    stars = Math.max(0, Math.floor(candidateData["stars"]));
  }

  const completedWorlds = sanitizeNumberArray(candidateData["completedWorlds"]);
  const completedStories = sanitizeStringArray(candidateData["completedStories"]);
  const completedMathQuizzes = sanitizeStringArray(candidateData["completedMathQuizzes"]);
  const completedTimesTables = sanitizeNumberArray(candidateData["completedTimesTables"], 1, 20);
  const completedTimesTablesCount = sanitizeNumberArray(candidateData["completedTimesTablesCount"], 1, 20);
  const hardWords = sanitizeStringArray(candidateData["hardWords"]);
  const bossDefeatedWorlds = sanitizeNumberArray(candidateData["bossDefeatedWorlds"]);
  const wordMastery = sanitizeWordMastery(candidateData["wordMastery"]);

  let dailyStreak = 0;
  if (
    typeof candidateData["dailyStreak"] === "number" &&
    Number.isFinite(candidateData["dailyStreak"])
  ) {
    dailyStreak = Math.max(0, Math.floor(candidateData["dailyStreak"]));
  }

  const lastPracticeDate = sanitizeDateKey(candidateData["lastPracticeDate"]);
  const dailyCompletedDate = sanitizeDateKey(candidateData["dailyCompletedDate"]);

  const rawCompanion = candidateData["companionId"];
  const companionId: CompanionId =
    typeof rawCompanion === "string" && VALID_COMPANIONS.has(rawCompanion as CompanionId)
      ? (rawCompanion as CompanionId)
      : "pikachu";

  let unlockedWorlds = sanitizeNumberArray(candidateData["unlockedWorlds"]);
  if (unlockedWorlds.length === 0 || !unlockedWorlds.includes(1)) {
    unlockedWorlds = Array.from(new Set([1, ...unlockedWorlds])).sort((a, b) => a - b);
  }

  // Self-heal: ensure unlockedWorlds includes up to max(completedWorlds) + 1 (bounded by MAX_WORLD_ID)
  let maxCompleted = 0;
  if (completedWorlds.length > 0) {
    maxCompleted = Math.max(...completedWorlds);
  }
  const requiredUnlocked = new Set<number>(unlockedWorlds);
  const nextWorldToUnlock = Math.min(MAX_WORLD_ID, maxCompleted + 1);
  for (let i = 1; i <= nextWorldToUnlock; i++) {
    requiredUnlocked.add(i);
  }
  unlockedWorlds = Array.from(requiredUnlocked).sort((a, b) => a - b);

  let totalPracticeSeconds = 0;
  if (
    typeof candidateData["totalPracticeSeconds"] === "number" &&
    Number.isFinite(candidateData["totalPracticeSeconds"])
  ) {
    totalPracticeSeconds = Math.max(0, Math.floor(candidateData["totalPracticeSeconds"]));
  }

  const practiceSecondsByDate: Record<string, number> = {};
  const rawByDate = candidateData["practiceSecondsByDate"];
  if (rawByDate && typeof rawByDate === "object" && !Array.isArray(rawByDate)) {
    for (const [key, val] of Object.entries(rawByDate as Record<string, unknown>)) {
      if (DATE_KEY_REGEX.test(key) && typeof val === "number" && Number.isFinite(val) && val > 0) {
        practiceSecondsByDate[key] = Math.floor(val);
      }
    }
  }

  return {
    unlockedWorlds,
    stars,
    hardWords,
    completedWorlds,
    completedStories,
    completedMathQuizzes,
    completedTimesTables,
    completedTimesTablesCount,
    wordMastery,
    dailyStreak,
    lastPracticeDate,
    dailyCompletedDate,
    companionId,
    bossDefeatedWorlds,
    totalPracticeSeconds,
    practiceSecondsByDate,
  };
}

export function parseProgress(raw: string | null): Progress {
  if (!raw) return { ...defaultProgress };
  try {
    const parsed = JSON.parse(raw);
    return validateProgress(parsed);
  } catch {
    return { ...defaultProgress };
  }
}

function loadProgressFromStorage(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return parseProgress(raw);
  } catch {
    return { ...defaultProgress };
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(loadProgressFromStorage);

  const saveUpdater = useCallback((updater: (prev: Progress) => Progress) => {
    setProgress((prev) => {
      const next = validateProgress(updater(prev));
      try {
        const payload: PersistedProgress = {
          version: CURRENT_PROGRESS_VERSION,
          data: next,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (err) {
        console.warn("localStorage write failed (QuotaExceededError or storage disabled)", err);
      }
      return next;
    });
  }, []);

  const touchStreak = (prev: Progress): Pick<Progress, "dailyStreak" | "lastPracticeDate"> =>
    computeUpdatedStreak(prev.dailyStreak, prev.lastPracticeDate);

  const addStars = useCallback(
    (count: number) => {
      if (!Number.isFinite(count) || count <= 0) return;
      saveUpdater((prev) => ({
        ...prev,
        ...touchStreak(prev),
        stars: prev.stars + Math.floor(count),
      }));
    },
    [saveUpdater]
  );

  const addHardWord = useCallback(
    (word: string) => {
      if (!word || typeof word !== "string") return;
      const clean = word.trim().toLowerCase();
      if (!clean) return;
      saveUpdater((prev) => {
        if (prev.hardWords.includes(clean)) return prev;
        return { ...prev, hardWords: [...prev.hardWords, clean] };
      });
    },
    [saveUpdater]
  );

  const removeHardWord = useCallback(
    (word: string) => {
      if (!word || typeof word !== "string") return;
      const clean = word.trim().toLowerCase();
      saveUpdater((prev) => ({
        ...prev,
        hardWords: prev.hardWords.filter((w) => w.toLowerCase() !== clean),
      }));
    },
    [saveUpdater]
  );

  /**
   * Records a real learning attempt for a word, updating its Leitner spaced-repetition
   * box, automatically adding missed words to `hardWords`, and graduating them out once
   * recalled correctly twice in a row.
   */
  const recordWordAttempt = useCallback(
    (word: string, isCorrect: boolean) => {
      if (!word || typeof word !== "string") return;
      const key = word.trim().toLowerCase();
      if (!key) return;
      saveUpdater((prev) => {
        const nextRec = computeNextMastery(prev.wordMastery[key], isCorrect);
        let nextHardWords = prev.hardWords;

        if (!isCorrect) {
          if (!nextHardWords.some((w) => w.toLowerCase() === key)) {
            nextHardWords = [...nextHardWords, key];
          }
        } else if (nextRec.streak >= 2) {
          // Graduate out of hardWords after 2 consecutive correct recalls!
          nextHardWords = nextHardWords.filter((w) => w.toLowerCase() !== key);
        }

        return {
          ...prev,
          ...touchStreak(prev),
          hardWords: nextHardWords,
          wordMastery: {
            ...prev.wordMastery,
            [key]: nextRec,
          },
        };
      });
    },
    [saveUpdater]
  );

  const setCompanion = useCallback(
    (companionId: CompanionId) => {
      if (!VALID_COMPANIONS.has(companionId)) return;
      saveUpdater((prev) => ({
        ...prev,
        companionId,
      }));
    },
    [saveUpdater]
  );

  const completeDailyMission = useCallback(() => {
    const todayKey = getLocalDateKey();
    saveUpdater((prev) => {
      const alreadyDoneToday = prev.dailyCompletedDate === todayKey;
      const starsToAdd = alreadyDoneToday ? 0 : REWARDS.DAILY_MISSION_COMPLETION;
      return {
        ...prev,
        ...touchStreak(prev),
        dailyCompletedDate: todayKey,
        stars: prev.stars + starsToAdd,
      };
    });
  }, [saveUpdater]);

  const defeatBoss = useCallback(
    (worldId: number) => {
      if (!Number.isInteger(worldId) || worldId < 1 || worldId > MAX_WORLD_ID) return;
      saveUpdater((prev) => {
        const alreadyDefeated = prev.bossDefeatedWorlds.includes(worldId);
        const updatedBosses = alreadyDefeated
          ? prev.bossDefeatedWorlds
          : [...prev.bossDefeatedWorlds, worldId];
        const isAlreadyCompleted = prev.completedWorlds.includes(worldId);
        const updatedCompleted = isAlreadyCompleted
          ? prev.completedWorlds
          : [...prev.completedWorlds, worldId];
        const nextWorld = worldId + 1;
        const shouldUnlockNext =
          nextWorld <= MAX_WORLD_ID && !prev.unlockedWorlds.includes(nextWorld);
        const updatedUnlocked = shouldUnlockNext
          ? [...prev.unlockedWorlds, nextWorld]
          : prev.unlockedWorlds;
        const starsToAdd = alreadyDefeated ? 0 : REWARDS.BOSS_DEFEAT_COMPLETION;

        return {
          ...prev,
          ...touchStreak(prev),
          stars: prev.stars + starsToAdd,
          bossDefeatedWorlds: updatedBosses,
          completedWorlds: updatedCompleted,
          unlockedWorlds: updatedUnlocked,
        };
      });
    },
    [saveUpdater]
  );

  const unlockWorld = useCallback(
    (worldId: number) => {
      if (!Number.isInteger(worldId) || worldId < 1 || worldId > MAX_WORLD_ID) return;
      saveUpdater((prev) => {
        if (prev.unlockedWorlds.includes(worldId)) return prev;
        return { ...prev, unlockedWorlds: [...prev.unlockedWorlds, worldId] };
      });
    },
    [saveUpdater]
  );

  const completeWorld = useCallback(
    (worldId: number) => {
      if (!Number.isInteger(worldId) || worldId < 1 || worldId > MAX_WORLD_ID) return;
      saveUpdater((prev) => {
        const isAlreadyCompleted = prev.completedWorlds.includes(worldId);
        const updatedCompleted = isAlreadyCompleted
          ? prev.completedWorlds
          : [...prev.completedWorlds, worldId];

        // Unlock next world if worldId + 1 <= MAX_WORLD_ID
        const nextWorld = worldId + 1;
        const shouldUnlockNext = nextWorld <= MAX_WORLD_ID && !prev.unlockedWorlds.includes(nextWorld);
        const updatedUnlocked = shouldUnlockNext
          ? [...prev.unlockedWorlds, nextWorld]
          : prev.unlockedWorlds;

        // Idempotent star reward
        const starsToAdd = isAlreadyCompleted ? 0 : REWARDS.WORLD_COMPLETION;

        return {
          ...prev,
          ...touchStreak(prev),
          stars: prev.stars + starsToAdd,
          completedWorlds: updatedCompleted,
          unlockedWorlds: updatedUnlocked,
        };
      });
    },
    [saveUpdater]
  );

  const completeStory = useCallback(
    (storyId: string) => {
      if (!storyId || typeof storyId !== "string") return;
      saveUpdater((prev) => {
        const currentCompleted = prev.completedStories;
        if (currentCompleted.includes(storyId)) return prev;
        return {
          ...prev,
          ...touchStreak(prev),
          stars: prev.stars + REWARDS.STORY_COMPLETION,
          completedStories: [...currentCompleted, storyId],
        };
      });
    },
    [saveUpdater]
  );

  const completeMathQuiz = useCallback(
    (quizId: string) => {
      if (!quizId || typeof quizId !== "string") return;
      saveUpdater((prev) => {
        const currentCompleted = prev.completedMathQuizzes;
        if (currentCompleted.includes(quizId)) return prev;
        return {
          ...prev,
          ...touchStreak(prev),
          stars: prev.stars + REWARDS.MATH_QUIZ_COMPLETION,
          completedMathQuizzes: [...currentCompleted, quizId],
        };
      });
    },
    [saveUpdater]
  );

  const completeTimesTable = useCallback(
    (tableId: number) => {
      if (!Number.isInteger(tableId) || tableId < 1 || tableId > 20) return;
      saveUpdater((prev) => {
        const currentCompleted = prev.completedTimesTables;
        if (currentCompleted.includes(tableId)) return prev;
        return {
          ...prev,
          ...touchStreak(prev),
          stars: prev.stars + REWARDS.TIMES_TABLE_COMPLETION,
          completedTimesTables: [...currentCompleted, tableId],
        };
      });
    },
    [saveUpdater]
  );

  const completeTimesTableCount = useCallback(
    (tableId: number) => {
      if (!Number.isInteger(tableId) || tableId < 1 || tableId > 20) return;
      saveUpdater((prev) => {
        const currentCompleted = prev.completedTimesTablesCount;
        if (currentCompleted.includes(tableId)) return prev;
        return {
          ...prev,
          ...touchStreak(prev),
          stars: prev.stars + REWARDS.TIMES_TABLE_COUNT_COMPLETION,
          completedTimesTablesCount: [...currentCompleted, tableId],
        };
      });
    },
    [saveUpdater]
  );

  const resetProgress = useCallback(() => {
    saveUpdater(() => ({ ...defaultProgress }));
  }, [saveUpdater]);

  const restoreProgress = useCallback(
    (next: Progress) => {
      saveUpdater(() => validateProgress(next));
    },
    [saveUpdater]
  );

  const addPracticeSeconds = useCallback(
    (seconds: number) => {
      const clean = Math.floor(seconds);
      if (!Number.isFinite(clean) || clean <= 0) return;
      const dateKey = getLocalDateKey();
      saveUpdater((prev) => ({
        ...prev,
        totalPracticeSeconds: prev.totalPracticeSeconds + clean,
        practiceSecondsByDate: {
          ...prev.practiceSecondsByDate,
          [dateKey]: (prev.practiceSecondsByDate[dateKey] ?? 0) + clean,
        },
      }));
    },
    [saveUpdater]
  );

  // Sync across browser tabs
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setProgress(loadProgressFromStorage());
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  return {
    progress,
    addStars,
    addHardWord,
    removeHardWord,
    recordWordAttempt,
    setCompanion,
    completeDailyMission,
    defeatBoss,
    unlockWorld,
    completeWorld,
    resetProgress,
    restoreProgress,
    addPracticeSeconds,
    completeStory,
    completeMathQuiz,
    completeTimesTable,
    completeTimesTableCount,
  };
}
