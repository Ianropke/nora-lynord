import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { TrophyCabinet } from "./TrophyCabinet";
import { defaultProgress, type Progress } from "../hooks/useProgress";

describe("TrophyCabinet insights and backup", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows phonics patterns that need practice in the parent tab", () => {
    const progress: Progress = {
      ...defaultProgress,
      stars: 25,
      wordMastery: {
        hvad: { box: 0, correct: 1, wrong: 3, streak: 0, lastSeenAt: 1, nextReviewAt: 2 },
        hvor: { box: 1, correct: 2, wrong: 1, streak: 1, lastSeenAt: 1, nextReviewAt: 2 },
      },
    };

    render(
      <TrophyCabinet
        progress={progress}
        onBack={vi.fn()}
        onRestoreProgress={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Forældre/i }));
    expect(screen.getByText("Lydmønstre der driller")).toBeInTheDocument();
    expect(screen.getByText("Stumt H (hv-)")).toBeInTheDocument();
    expect(screen.getByText(/4 fejl/)).toBeInTheDocument();
    expect(screen.getByText("Gem backup")).toBeInTheDocument();
    expect(screen.getByText("Gendan backup")).toBeInTheDocument();
    expect(screen.getByText("Hent alle ord til offline")).toBeInTheDocument();
  });
});
