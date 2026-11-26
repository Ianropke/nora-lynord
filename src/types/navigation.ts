import { worlds, MAX_WORLD_ID } from "../data/words";
import { stories } from "../data/stories";
import { mathQuizzes } from "../data/math";

export type ScreenState =
  | { type: "home" }
  | { type: "world-menu"; worldId: number }
  | { type: "trophy-cabinet" }
  | { type: "game"; worldId: number; gameId: string }
  | { type: "story-shelf" }
  | { type: "story-reader"; storyId: string }
  | { type: "math-shelf" }
  | { type: "math-quiz"; quizId: string }
  | { type: "times-table-shelf" }
  | { type: "times-table-game"; tableId: number; mode: "count" | "quiz" };

export function isValidWorldId(worldId: number): boolean {
  return Number.isInteger(worldId) && worldId >= 1 && worldId <= MAX_WORLD_ID && worlds.some((w) => w.id === worldId);
}

export function isValidStoryId(storyId: string): boolean {
  return typeof storyId === "string" && stories.some((s) => s.id === storyId);
}

export function isValidQuizId(quizId: string): boolean {
  return typeof quizId === "string" && mathQuizzes.some((q) => q.id === quizId);
}

export function isValidTableId(tableId: number): boolean {
  return Number.isInteger(tableId) && tableId >= 1 && tableId <= 20;
}
