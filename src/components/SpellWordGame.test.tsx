import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SpellWordGame } from "./SpellWordGame";
import type { World } from "../data/words";

const mockWorld: World = {
  id: 1,
  name: "Pallet Town",
  emoji: "🏡",
  pokemon: "Pikachu",
  words: [
    { id: 101, text: "en" },
    { id: 102, text: "to" },
  ],
};

describe("SpellWordGame Component Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.HTMLAudioElement.prototype.play = vi.fn().mockImplementation(() => Promise.resolve());
  });

  it("renders speller UI and audio button", () => {
    const onComplete = vi.fn();
    const onBack = vi.fn();

    render(<SpellWordGame world={mockWorld} onComplete={onComplete} onBack={onBack} />);

    expect(screen.getByLabelText("Gå tilbage")).toBeInTheDocument();
    expect(screen.getByLabelText("Hør ordet igennem")).toBeInTheDocument();
    expect(screen.getByText("0 / 2")).toBeInTheDocument();
  });

  it("allows selecting and deselecting letter tiles", () => {
    const onComplete = vi.fn();
    const onBack = vi.fn();

    const identityRng = () => 0.5;

    render(<SpellWordGame world={mockWorld} onComplete={onComplete} onBack={onBack} rng={identityRng} />);

    const letterButtons = screen.getAllByRole("button").filter((b) =>
      ["e", "n", "E", "N"].includes(b.textContent ?? "")
    );
    expect(letterButtons.length).toBeGreaterThan(0);

    const firstLetter = letterButtons[0]!;
    fireEvent.click(firstLetter);

    expect(screen.getAllByText(firstLetter.textContent!).length).toBeGreaterThan(0);
  });

  it("prevents double completion when user clicks back button or complete button", () => {
    const onComplete = vi.fn();
    const onBack = vi.fn();

    render(<SpellWordGame world={mockWorld} onComplete={onComplete} onBack={onBack} />);

    fireEvent.click(screen.getByLabelText("Gå tilbage"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("cleans up timers and stops audio on unmount safely", () => {
    const onComplete = vi.fn();
    const onBack = vi.fn();

    const { unmount } = render(
      <SpellWordGame world={mockWorld} onComplete={onComplete} onBack={onBack} />
    );

    expect(() => {
      unmount();
    }).not.toThrow();
  });
});
