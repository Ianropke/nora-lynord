import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ShowPooja } from "./ShowPooja";
import { defaultProgress, type Progress } from "../hooks/useProgress";
import { getLocalDateKey } from "../utils/spacedRepetition";

describe("ShowPooja", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows honest message when no practice time has been recorded yet", () => {
    render(<ShowPooja progress={defaultProgress} onBack={vi.fn()} />);

    expect(screen.getByText("Vis Pooja")).toBeInTheDocument();
    expect(screen.getByText(/tid før opdateringen blev ikke målt/i)).toBeInTheDocument();
    expect(screen.getByText("Ingen svære ord registreret endnu.")).toBeInTheDocument();
  });

  it("renders learned words, practice time, and tricky words/patterns", () => {
    const todayKey = getLocalDateKey();
    const progress: Progress = {
      ...defaultProgress,
      stars: 30,
      completedWorlds: [1, 2],
      hardWords: ["hvad"],
      totalPracticeSeconds: 720,
      practiceSecondsByDate: { [todayKey]: 300 },
      wordMastery: {
        sol: { box: 4, correct: 5, wrong: 0, streak: 5, lastSeenAt: 1, nextReviewAt: 2 },
        hvad: { box: 0, correct: 1, wrong: 3, streak: 0, lastSeenAt: 1, nextReviewAt: 2 },
      },
    };

    render(<ShowPooja progress={progress} onBack={vi.fn()} onOpenClinic={vi.fn()} />);

    expect(screen.getByText(/30 stjerner & 2 badges!/i)).toBeInTheDocument();
    expect(screen.getByText("12 min")).toBeInTheDocument();
    expect(screen.getAllByText("5 min")).toHaveLength(2);
    expect(screen.getByText("sol")).toBeInTheDocument();
    expect(screen.getByText("hvad")).toBeInTheDocument();
    expect(screen.getByText("Stumt H (hv-)")).toBeInTheDocument();
  });
});
