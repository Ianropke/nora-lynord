/**
 * Spaced Repetition & Adaptive Learning Engine (Leitner / SM-2 Child Hybrid)
 *
 * State-of-the-art memory scheduling for sight words & spelling:
 * - Box 0: Ny / Ikke øvet
 * - Box 1: Lærer nu (genopfriskes samme dag / 4 timer)
 * - Box 2: På vej (genopfriskes om 1 dag)
 * - Box 3: Kendt (genopfriskes om 3 dage)
 * - Box 4: Sikker (genopfriskes om 7 dage)
 * - Box 5: Lynord-Mester! (genopfriskes om 21 dage)
 */

import { worlds, type Word } from "../data/words";

export interface WordMasteryRecord {
  /** Leitner mastery box: 0 (new) to 5 (mastered) */
  box: number;
  /** Number of correct recalls */
  correct: number;
  /** Number of incorrect attempts */
  wrong: number;
  /** Consecutive correct recalls */
  streak: number;
  /** Timestamp (ms) of last attempt */
  lastSeenAt: number;
  /** Timestamp (ms) when next review is due */
  nextReviewAt: number;
}

export type WordMasteryMap = Record<string, WordMasteryRecord>;

export type CompanionId = "pikachu" | "eevee" | "bulbasaur" | "piplup";

export interface CompanionStage {
  stage: 1 | 2 | 3 | 4;
  minStars: number;
  title: string;
  name: string;
  emoji: string;
  auraClass: string;
  motto: string;
}

export interface CompanionDefinition {
  id: CompanionId;
  label: string;
  accentFrom: string;
  accentTo: string;
  stages: CompanionStage[];
}

export const COMPANIONS: CompanionDefinition[] = [
  {
    id: "pikachu",
    label: "Pikachu",
    accentFrom: "#FACC15",
    accentTo: "#F97316",
    stages: [
      { stage: 1, minStars: 0, title: "Lille Gnist", name: "Pichu", emoji: "🐣", auraClass: "from-yellow-300 to-amber-500", motto: "Klar til de første lynord!" },
      { stage: 2, minStars: 30, title: "Lyn-Makker", name: "Pikachu", emoji: "⚡", auraClass: "from-yellow-400 to-orange-500", motto: "Din hjerne lyser som et lyn!" },
      { stage: 3, minStars: 120, title: "Torden-Mester", name: "Raichu", emoji: "🌩️", auraClass: "from-amber-400 to-red-500", motto: "Ingen ord er for svære for os!" },
      { stage: 4, minStars: 260, title: "Legendarisk Lyn", name: "Mega Pikachu", emoji: "👑", auraClass: "from-yellow-300 via-amber-400 to-yellow-500", motto: "Ægte Ord- & Regne-Champion!" },
    ],
  },
  {
    id: "eevee",
    label: "Eevee",
    accentFrom: "#F59E0B",
    accentTo: "#EC4899",
    stages: [
      { stage: 1, minStars: 0, title: "Nysgerrig Ræv", name: "Eevee", emoji: "🦊", auraClass: "from-amber-400 to-orange-500", motto: "Hvert nyt ord er et eventyr!" },
      { stage: 2, minStars: 30, title: "Stjerne-Eevee", name: "Sylveon", emoji: "🎀", auraClass: "from-pink-400 to-rose-500", motto: "Du øver dig så sejt!" },
      { stage: 3, minStars: 120, title: "Måne-Vogter", name: "Umbreon", emoji: "🌙", auraClass: "from-indigo-400 to-purple-600", motto: "Rolig, skarp og super klog!" },
      { stage: 4, minStars: 260, title: "Sol-Champion", name: "Espeon", emoji: "✨", auraClass: "from-fuchsia-400 via-purple-400 to-amber-300", motto: "Du mestrer hele universet!" },
    ],
  },
  {
    id: "bulbasaur",
    label: "Bulbasaur",
    accentFrom: "#34D399",
    accentTo: "#059669",
    stages: [
      { stage: 1, minStars: 0, title: "Lille Spire", name: "Bulbasaur", emoji: "🌱", auraClass: "from-emerald-400 to-teal-500", motto: "Små skridt får hjernen til at gro!" },
      { stage: 2, minStars: 30, title: "Blomster-Ven", name: "Ivysaur", emoji: "🌿", auraClass: "from-green-400 to-emerald-600", motto: "Se hvor meget du vokser!" },
      { stage: 3, minStars: 120, title: "Skov-Mester", name: "Venusaur", emoji: "🌺", auraClass: "from-teal-400 to-green-600", motto: "Stærk som en kæmpe eg!" },
      { stage: 4, minStars: 260, title: "Natur-Champion", name: "Mega Venusaur", emoji: "🌳", auraClass: "from-emerald-300 via-teal-400 to-lime-400", motto: "En rigtig visdoms-mester!" },
    ],
  },
  {
    id: "piplup",
    label: "Piplup",
    accentFrom: "#38BDF8",
    accentTo: "#2563EB",
    stages: [
      { stage: 1, minStars: 0, title: "Frisk Pingvin", name: "Piplup", emoji: "🐧", auraClass: "from-sky-400 to-blue-500", motto: "Klar til at dykke ned i ord!" },
      { stage: 2, minStars: 30, title: "Bølge-Surf", name: "Prinplup", emoji: "🌊", auraClass: "from-cyan-400 to-blue-600", motto: "Du glider lige igennem opgaverne!" },
      { stage: 3, minStars: 120, title: "Is-Kejser", name: "Empoleon", emoji: "❄️", auraClass: "from-blue-400 to-indigo-600", motto: "Kølig hjerne og skarpe svar!" },
      { stage: 4, minStars: 260, title: "Hav-Champion", name: "Kejser Empoleon", emoji: "🔱", auraClass: "from-cyan-300 via-sky-400 to-indigo-400", motto: "Ustoppelig lærings-champion!" },
    ],
  },
];

export const BOX_INTERVAL_MS: Record<number, number> = {
  0: 0,
  1: 4 * 60 * 60 * 1000,       // 4 hours
  2: 24 * 60 * 60 * 1000,      // 1 day
  3: 3 * 24 * 60 * 60 * 1000,  // 3 days
  4: 7 * 24 * 60 * 60 * 1000,  // 7 days
  5: 21 * 24 * 60 * 60 * 1000, // 21 days
};

export const BOX_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: "Ny", color: "text-slate-300" },
  1: { label: "Øver nu", color: "text-amber-300" },
  2: { label: "På vej", color: "text-sky-300" },
  3: { label: "Kendt", color: "text-indigo-300" },
  4: { label: "Sikker", color: "text-emerald-300" },
  5: { label: "Mester!", color: "text-yellow-300" },
};

/**
 * Computes updated Leitner/SM-2 mastery record after a single attempt.
 */
export function computeNextMastery(
  existing: WordMasteryRecord | undefined,
  isCorrect: boolean,
  now: number = Date.now()
): WordMasteryRecord {
  const prev: WordMasteryRecord = existing ?? {
    box: 0,
    correct: 0,
    wrong: 0,
    streak: 0,
    lastSeenAt: 0,
    nextReviewAt: 0,
  };

  if (isCorrect) {
    const nextBox = Math.min(5, prev.box + 1);
    const interval = BOX_INTERVAL_MS[nextBox] ?? BOX_INTERVAL_MS[5]!;
    return {
      box: nextBox,
      correct: prev.correct + 1,
      wrong: prev.wrong,
      streak: prev.streak + 1,
      lastSeenAt: now,
      nextReviewAt: now + interval,
    };
  } else {
    // Gentle drop (never completely zeroed if previously known, to avoid frustration,
    // but schedules immediate reinforcement)
    const nextBox = prev.box >= 3 ? 1 : 0;
    return {
      box: nextBox,
      correct: prev.correct,
      wrong: prev.wrong + 1,
      streak: 0,
      lastSeenAt: now,
      nextReviewAt: now, // Due immediately for spaced re-exposure
    };
  }
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeUpdatedStreak(
  currentStreak: number,
  lastPracticeDate: string | null,
  todayKey: string = getLocalDateKey()
): { dailyStreak: number; lastPracticeDate: string } {
  if (!lastPracticeDate) {
    return { dailyStreak: Math.max(1, currentStreak), lastPracticeDate: todayKey };
  }
  if (lastPracticeDate === todayKey) {
    return { dailyStreak: Math.max(1, currentStreak), lastPracticeDate: todayKey };
  }

  // Check if lastPracticeDate was yesterday
  const todayDate = new Date(`${todayKey}T12:00:00`);
  const lastDate = new Date(`${lastPracticeDate}T12:00:00`);
  const diffDays = Math.round((todayDate.getTime() - lastDate.getTime()) / (24 * 60 * 60 * 1000));

  if (diffDays === 1) {
    return { dailyStreak: currentStreak + 1, lastPracticeDate: todayKey };
  }
  // Streak paused -> gently restart at 1
  return { dailyStreak: 1, lastPracticeDate: todayKey };
}

export function getCompanionEvolution(companionId: CompanionId, stars: number): {
  companion: CompanionDefinition;
  current: CompanionStage;
  next: CompanionStage | null;
  progressToNext: number;
} {
  const companion = COMPANIONS.find((c) => c.id === companionId) ?? COMPANIONS[0]!;
  let current = companion.stages[0]!;
  let next: CompanionStage | null = null;

  for (let i = 0; i < companion.stages.length; i++) {
    const stage = companion.stages[i]!;
    if (stars >= stage.minStars) {
      current = stage;
      next = companion.stages[i + 1] ?? null;
    }
  }

  if (!next) {
    return { companion, current, next: null, progressToNext: 100 };
  }

  const span = Math.max(1, next.minStars - current.minStars);
  const progressToNext = Math.min(
    100,
    Math.max(0, Math.round(((stars - current.minStars) / span) * 100))
  );

  return { companion, current, next, progressToNext };
}

/**
 * Selects up to `limit` adaptive words for Nora's Daily Mission:
 * Priority 1: Hard words (recently missed)
 * Priority 2: Due spaced-repetition words (nextReviewAt <= now)
 * Priority 3: Fresh or low-box words from her highest unlocked world
 */
export function selectDailyMissionWords(
  unlockedWorlds: number[],
  hardWords: string[],
  wordMastery: WordMasteryMap,
  limit: number = 6,
  now: number = Date.now()
): { words: Word[]; dueCount: number; hardCount: number; freshCount: number } {
  const unlockedSet = new Set(unlockedWorlds.length > 0 ? unlockedWorlds : [1]);
  const unlockedPool: Word[] = worlds
    .filter((w) => unlockedSet.has(w.id))
    .flatMap((w) => w.words);

  const byText = new Map<string, Word>();
  for (const w of worlds.flatMap((wo) => wo.words)) {
    byText.set(w.text.toLowerCase(), w);
  }

  const picked: Word[] = [];
  const pickedSet = new Set<string>();

  const tryAdd = (w: Word | undefined): boolean => {
    if (!w) return false;
    const key = w.text.toLowerCase();
    if (pickedSet.has(key) || picked.length >= limit) return false;
    pickedSet.add(key);
    picked.push(w);
    return true;
  };

  let hardCount = 0;
  let dueCount = 0;
  let freshCount = 0;

  // 1. Hard words first (up to 3 so the session feels encouraging, not overwhelming)
  for (const hw of hardWords) {
    if (hardCount >= 3) break;
    if (tryAdd(byText.get(hw.toLowerCase()))) hardCount++;
  }

  // 2. Due spaced-repetition words sorted by lowest box then oldest review
  const dueCandidates = unlockedPool
    .filter((w) => {
      const rec = wordMastery[w.text.toLowerCase()];
      return rec && rec.box < 5 && rec.nextReviewAt <= now;
    })
    .sort((a, b) => {
      const ra = wordMastery[a.text.toLowerCase()]!;
      const rb = wordMastery[b.text.toLowerCase()]!;
      if (ra.box !== rb.box) return ra.box - rb.box;
      return ra.nextReviewAt - rb.nextReviewAt;
    });

  for (const w of dueCandidates) {
    if (tryAdd(w)) dueCount++;
  }

  // 3. Frontier words from the highest unlocked world (Zone of Proximal Development)
  const highestUnlockedId = Math.max(...Array.from(unlockedSet));
  const frontierWorld = worlds.find((w) => w.id === highestUnlockedId) ?? worlds[0]!;
  const frontierWords = [...frontierWorld.words].sort((a, b) => {
    const ba = wordMastery[a.text.toLowerCase()]?.box ?? 0;
    const bb = wordMastery[b.text.toLowerCase()]?.box ?? 0;
    return ba - bb;
  });

  for (const w of frontierWords) {
    if (tryAdd(w)) freshCount++;
  }

  // 4. Fill remaining slots from unlocked pool if still short
  for (const w of unlockedPool) {
    if (picked.length >= limit) break;
    if (tryAdd(w)) freshCount++;
  }

  return { words: picked, dueCount, hardCount, freshCount };
}

/**
 * Returns mastery statistics for a specific world (for route progress bars).
 */
export function getWorldMasterySummary(
  worldWords: Word[],
  wordMastery: WordMasteryMap
): { practicedCount: number; masteredCount: number; total: number; percent: number } {
  const total = worldWords.length;
  let practicedCount = 0;
  let masteredCount = 0;

  for (const w of worldWords) {
    const rec = wordMastery[w.text.toLowerCase()];
    if (rec && (rec.correct > 0 || rec.wrong > 0)) {
      practicedCount++;
    }
    if (rec && rec.box >= 3) {
      masteredCount++;
    }
  }

  const percent = total > 0 ? Math.round((masteredCount / total) * 100) : 0;
  return { practicedCount, masteredCount, total, percent };
}

/**
 * Overall learning summary for Parent Insights & Trainer Card.
 */
export function getOverallMasteryStats(wordMastery: WordMasteryMap) {
  const entries = Object.entries(wordMastery);
  let totalCorrect = 0;
  let totalWrong = 0;
  let masteredWords = 0; // box >= 4
  let learningWords = 0; // box 1..3
  let dueNow = 0;
  const now = Date.now();

  for (const [, rec] of entries) {
    totalCorrect += rec.correct;
    totalWrong += rec.wrong;
    if (rec.box >= 4) masteredWords++;
    else if (rec.box >= 1) learningWords++;
    if (rec.box < 5 && rec.nextReviewAt <= now) dueNow++;
  }

  const totalAttempts = totalCorrect + totalWrong;
  const accuracyPercent =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;

  return {
    practicedWords: entries.length,
    masteredWords,
    learningWords,
    dueNow,
    totalCorrect,
    totalWrong,
    totalAttempts,
    accuracyPercent,
  };
}
